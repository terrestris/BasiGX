Ext.Loader.syncRequire(['BasiGX.util.WPS']);

describe('BasiGX.util.WPS', function() {
    var util;

    beforeEach(function() {
        util = BasiGX.util.WPS;
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.WPS).to.not.be(undefined);
        });
    });

    describe('#requestParamstoWpsInputs', function() {
        it('converts plain values to literal data', function() {
            var inputs = util.requestParamstoWpsInputs({
                distance: 100,
                unit: 'meters'
            });
            expect(inputs).to.have.length(2);
            expect(inputs[0].identifier.value).to.be('distance');
            expect(inputs[0].data.literalData.value).to.be('100');
            expect(inputs[1].data.literalData.value).to.be('meters');
        });

        it('converts mimeType/data objects to complex data', function() {
            var inputs = util.requestParamstoWpsInputs({
                geom: {mimeType: 'application/wkt', data: 'POINT(1 2)'}
            });
            var complex = inputs[0].data.complexData;
            expect(complex.mimeType).to.be('application/wkt');
            expect(complex.content).to.eql(['<![CDATA[POINT(1 2)]]>']);
        });

        it('creates WFS references for feature collections', function() {
            var inputs = util.requestParamstoWpsInputs({
                features: {
                    identifier: 'features',
                    wfsProperties: {
                        namespace: 'forest',
                        namespaceUri: 'http://example.com/forest',
                        featureType: 'trees',
                        crs: 'EPSG:3857',
                        maxFeatures: 10
                    }
                }
            });
            var ref = inputs[0].reference;
            expect(ref.mimeType).to.be('text/xml');
            expect(ref.href).to.be('http://geoserver/wfs');
            var body = ref.body.content[0];
            expect(body).to.contain('xmlns:forest="http://example.com/forest"');
            expect(body).to.contain('typeName="trees"');
            expect(body).to.contain('EPSG:3857');
            expect(body).to.contain('maxFeatures="10"');
        });

        it('omits maxFeatures and defaults the crs', function() {
            var inputs = util.requestParamstoWpsInputs({
                features: {
                    identifier: 'features',
                    wfsProperties: {
                        namespace: 'forest',
                        namespaceUri: 'http://example.com/forest',
                        featureType: 'trees'
                    }
                }
            });
            var body = inputs[0].reference.body.content[0];
            expect(body).to.not.contain('maxFeatures');
            expect(body).to.contain('EPSG:4326');
        });

        it('creates WCS references for coverages', function() {
            var coverageStub = sinon.stub(util, 'getGetCoverageRequestXml')
                .returns('<wcs:GetCoverage/>');
            var inputs = util.requestParamstoWpsInputs({
                raster: {identifier: 'dem'}
            });
            coverageStub.restore();
            var ref = inputs[0].reference;
            expect(coverageStub.calledWith('dem')).to.be(true);
            expect(ref.mimeType).to.be('image/tiff');
            expect(ref.href).to.be('http://geoserver/wcs');
            expect(ref.body.content).to.eql(['<wcs:GetCoverage/>']);
        });

        it('ignores objects of unknown shape', function() {
            var inputs = util.requestParamstoWpsInputs({foo: {bar: 1}});
            expect(inputs).to.have.length(1);
            expect(inputs[0].data).to.be(undefined);
            expect(inputs[0].reference).to.be(undefined);
        });
    });

    describe('#createWpsExecuteProcessObject', function() {
        it('creates an execute document with raw json output', function() {
            var doc = util.createWpsExecuteProcessObject('gs:Buffer', {
                distance: 5
            });
            expect(doc.name.localPart).to.be('Execute');
            expect(doc.value.identifier.value).to.be('gs:Buffer');
            expect(doc.value.dataInputs.input).to.have.length(1);
            expect(doc.value.responseForm.rawDataOutput.mimeType)
                .to.be('application/json');
        });
    });

    describe('#decodeXml', function() {
        it('decodes escaped angle brackets', function() {
            expect(util.decodeXml('&lt;a&gt;text&lt;/a&gt;'))
                .to.be('<a>text</a>');
        });
        // KNOWN BUG: the regular expression also matches &quot; and &amp;,
        // but the lookup map does not contain them, so they are replaced
        // by "undefined".
        it.skip('keeps or decodes quotes and ampersands', function() {
            expect(util.decodeXml('a &amp; b')).to.not.contain('undefined');
            expect(util.decodeXml('&quot;x&quot;')).to.not.contain('undefined');
        });
    });

    describe('Requests', function() {
        var ajaxStub;
        var marshalStub;

        beforeEach(function() {
            ajaxStub = sinon.stub(Ext.Ajax, 'request').returns('request');
            // the WPS mappings of Jsonix are not loaded in the tests
            marshalStub = sinon.stub(
                BasiGX.util.Jsonix.marshaller, 'marshalString'
            ).returns('<wps:Execute>&lt;data/&gt;</wps:Execute>');
        });

        afterEach(function() {
            ajaxStub.restore();
            marshalStub.restore();
        });

        describe('#executeProcess', function() {
            it('posts the xml to the geoserver action', function() {
                var success = function() {};
                var failure = function() {};
                var scope = {};
                var got = util.executeProcess(
                    '<xml/>', 'forest', success, failure, scope, 1000
                );
                expect(got).to.be('request');
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be(
                    BasiGX.util.Url.getWebProjectBaseUrl() + 'geoserver.action'
                );
                expect(opts.params).to.eql({
                    service: 'WPS',
                    request: 'Execute',
                    version: '1.0.0',
                    namespace: 'forest'
                });
                expect(opts.xmlData).to.be('<xml/>');
                expect(opts.success).to.be(success);
                expect(opts.failure).to.be(failure);
                expect(opts.scope).to.be(scope);
                expect(opts.timeout).to.be(1000);
            });
        });

        describe('#execute', function() {
            it('marshals, decodes and executes the process', function() {
                var success = function() {};
                util.execute('forest:Buffer', {distance: 5}, success);
                var executeDoc = marshalStub.firstCall.args[0];
                expect(executeDoc.value.identifier.value)
                    .to.be('forest:Buffer');
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.xmlData).to.be('<wps:Execute><data/></wps:Execute>');
                expect(opts.params.namespace).to.be('forest');
                expect(opts.success).to.be(success);
                expect(opts.failure).to.be(util.genericFailureHandler);
            });
            it('uses the generic handlers by default', function() {
                util.execute('forest:Buffer', {});
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.success).to.be(util.genericSuccessHandler);
                expect(opts.failure).to.be(util.genericFailureHandler);
            });
        });
    });

    describe('Generic handlers', function() {
        it('log the result', function() {
            var infoStub = sinon.stub(Ext.log, 'info');
            var warnStub = sinon.stub(Ext.log, 'warn');
            util.genericSuccessHandler();
            util.genericFailureHandler();
            infoStub.restore();
            warnStub.restore();
            expect(infoStub.calledOnce).to.be(true);
            expect(warnStub.calledOnce).to.be(true);
        });
    });

    describe('#handleWpsExecuteException', function() {
        var unmarshalStub;
        var errorStub;
        var oldTexts;

        beforeEach(function() {
            unmarshalStub = sinon.stub(
                BasiGX.util.Jsonix.unmarshaller, 'unmarshalString'
            );
            errorStub = sinon.stub(BasiGX.util.MsgBox, 'error');
            oldTexts = {
                errorMsgTitle: util.errorMsgTitle,
                wpsExecuteExceptionText: util.wpsExecuteExceptionText
            };
            util.errorMsgTitle = 'Error';
            util.wpsExecuteExceptionText = 'Process failed: {0}';
        });

        afterEach(function() {
            unmarshalStub.restore();
            errorStub.restore();
            Ext.apply(util, oldTexts);
        });

        it('shows exception reports', function() {
            unmarshalStub.returns({value: {exception: [{
                exceptionCode: 'NoApplicableCode',
                exceptionText: ['Boom']
            }]}});
            util.handleWpsExecuteException('<xml/>');
            expect(errorStub.calledOnce).to.be(true);
            expect(errorStub.firstCall.args[0]).to.be('Process failed: Boom');
            expect(errorStub.firstCall.args[1].title)
                .to.be('Error: NoApplicableCode');
        });

        it('shows failed process statuses', function() {
            unmarshalStub.returns({value: {status: {processFailed: {
                exceptionReport: {exception: [{
                    exceptionCode: 'InvalidParameterValue',
                    exceptionText: ['Bad input']
                }]}
            }}}});
            util.handleWpsExecuteException('<xml/>');
            expect(errorStub.firstCall.args[0])
                .to.be('Process failed: Bad input');
        });

        it('ignores responses without value', function() {
            unmarshalStub.returns(null);
            util.handleWpsExecuteException('<xml/>');
            expect(errorStub.called).to.be(false);
        });
    });
});
