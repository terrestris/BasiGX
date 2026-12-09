Ext.Loader.syncRequire(['BasiGX.view.form.AddWms']);

describe('BasiGX.view.form.AddWms', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.form.AddWms).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.form.AddWms');
            expect(inst).to.be.a(BasiGX.view.form.AddWms);
            // teardown
            inst.destroy();
        });
    });

    describe('Rendering', function() {
        var form = null;
        beforeEach(function() {
            form = Ext.create('BasiGX.view.form.AddWms', {
                renderTo: Ext.getBody()
            });
        });
        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
        });

        it('can be rendered', function() {
            expect(form).to.be.a(BasiGX.view.form.AddWms);
        });
        it('id attribute looks as expected', function() {
            var gotId = form.getEl().id;
            expect(/^basigx-form-addwms/.test(gotId)).to.be(true);
        });
        it('renders both a textfield and a combo by default', function() {
            var textfield = form.down('textfield[name="url"]');
            expect(textfield).to.be.ok();
            expect(textfield).to.be.an(Ext.form.field.Text);

            var combo = form.down('combo[name="urlCombo"]');
            expect(combo).to.be.ok();
            expect(combo).to.be.an(Ext.form.field.ComboBox);
        });

        it('ensures only one of combo/textfield is visible', function() {
            var textfield = form.down('textfield[name="url"]');
            var combo = form.down('combo[name="urlCombo"]');
            expect(textfield.isVisible()).to.not.be(combo.isVisible());
        });

        it('renders the textfield if no wmsBaseUrls', function() {
            var textfield = form.down('textfield[name="url"]');
            var combo = form.down('combo[name="urlCombo"]');
            expect(textfield.isVisible()).to.be(true);
            expect(combo.isVisible()).to.be(false);
        });

        it('renders the combo if some wmsBaseUrls', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.AddWms', {
                renderTo: Ext.getBody(),
                wmsBaseUrls: ['foo', 'fighter']
            });
            var textfield = form.down('textfield[name="url"]');
            var combo = form.down('combo[name="urlCombo"]');
            expect(textfield.isVisible()).to.be(false);
            expect(combo.isVisible()).to.be(true);
        });

        it('can be configured with a default URL (textfield)', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.AddWms', {
                renderTo: Ext.getBody(),
                defaultUrl: 'Peter'
            });
            var textfield = form.down('textfield[name="url"]');
            expect(textfield.getValue()).to.be('Peter');
        });

        it('can be configured with a default URL (combo)', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.AddWms', {
                renderTo: Ext.getBody(),
                defaultUrl: 'Kalle'
            });
            var combo = form.down('combo[name="urlCombo"]');
            expect(combo.getValue()).to.be('Kalle');
        });

        it('has a version selection container by default', function() {
            var versionContainer = form.down('fieldcontainer');
            expect(versionContainer).to.be.ok();
            expect(versionContainer.isVisible()).to.be(true);
        });

        it('hides version selection, if autoDetectVersion=true', function() {
            form.destroy();
            form = Ext.create('BasiGX.view.form.AddWms', {
                renderTo: Ext.getBody(),
                autoDetectVersion: true
            });
            var versionContainer = form.down('fieldcontainer');
            expect(versionContainer).to.be.ok();
            expect(versionContainer.isVisible()).to.be(false);
        });

    });

    describe('Initialisation', function() {
        it('creates one parser during initialisation', function() {
            var form = Ext.create('BasiGX.view.form.AddWms');
            expect(form.parser).to.be.ok();
            expect(form.parser).to.be.an(ol.format.WMSCapabilities);
            form.destroy();
            // teardown manually, only one test herein
        });
    });

    describe('Behaviour', function() {
        var form = null;
        beforeEach(function() {
            form = Ext.create('BasiGX.view.form.AddWms', {
                renderTo: Ext.getBody()
            });
        });
        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
        });
        describe('fetches layers of a server', function() {
            var numExpectedLayers = 8;
            it('works with 1.3.0', function(done) {
                form.down('[name="url"]').setValue('/resources/ows/service-1.3.0.xml');
                form.down('[name="requestLayersBtn"]').click();

                window.setTimeout(function() {
                    var checkboxes = form.query('[name="fs-available-layers"] checkbox');
                    expect(checkboxes.length).to.be(numExpectedLayers);
                    done();
                }, 50);
            });
            it('works with 1.1.1', function(done) {
                form.down('[name="url"]').setValue('/resources/ows/service-1.1.1.xml');
                form.down('[name="requestLayersBtn"]').click();
                window.setTimeout(function() {
                    var checkboxes = form.query('[name="fs-available-layers"] checkbox');
                    expect(checkboxes.length).to.be(numExpectedLayers);
                    done();
                }, 50);
            });
        });

        describe('selection state determines if a layer can be added', function() {
            var selPrefix = '[name="fs-available-layers"] ';
            var addToMapBtn;
            var checkboxes;
            beforeEach(function(done) {
                if (!form) {
                    form = Ext.create('BasiGX.view.form.AddWms', {
                        renderTo: Ext.getBody()
                    });
                }
                form.down('[name="url"]').setValue('/resources/ows/service-1.3.0.xml');
                form.down('[name="requestLayersBtn"]').click();
                window.setTimeout(function() {
                    addToMapBtn = form.down('button[name="add-checked-layers"]');
                    checkboxes = form.query(selPrefix + 'checkbox');
                    done();
                }, 50);
            });

            afterEach(function() {
                if (form) {
                    form.destroy();
                    form = null;
                }
            });

            it('renders the button initially disabled', function() {
                var checkedCheckboxes = form.query(selPrefix + 'checkbox[checked=true]');
                expect(checkedCheckboxes.length).to.be(0);
                expect(addToMapBtn.isDisabled()).to.be(true);
            });

            it('enables the add to map button if at least one selected', function(done) {
                // check a checkbox, button should be enabled
                checkboxes[0].setValue(true);
                var checkedCheckboxes;
                addToMapBtn = form.down('button[name="add-checked-layers"]');

                window.setTimeout(function() {
                    checkedCheckboxes = form.query(selPrefix + 'checkbox[checked=true]');
                    expect(checkedCheckboxes.length).to.be(1);
                    expect(addToMapBtn.isDisabled()).to.be(false);

                    // check another one
                    checkboxes[1].setValue(true);
                    checkedCheckboxes = form.query(selPrefix + 'checkbox[checked=true]');
                    expect(checkedCheckboxes.length).to.be(2);
                    expect(addToMapBtn.isDisabled()).to.be(false);

                    // uncheck the last, still one checked
                    checkboxes[1].setValue(false);
                    checkedCheckboxes = form.query(selPrefix + 'checkbox[checked=true]');
                    expect(checkedCheckboxes.length).to.be(1);
                    expect(addToMapBtn.isDisabled()).to.be(false);

                    done();
                }, 50);
            });

            it('disables the button as soon as no more are selected', function(done) {
                checkboxes[0].setValue(false);

                window.setTimeout(function() {
                    var checkedCheckboxes = form.query(selPrefix + 'checkbox[checked=true]');
                    addToMapBtn = form.down('button[name="add-checked-layers"]');
                    expect(checkedCheckboxes.length).to.be(0);
                    expect(addToMapBtn.isDisabled()).to.be(true);

                    done();
                }, 50);
            });
        });

        describe('form can be resetted', function() {
            var selPrefix = '[name="fs-available-layers"] ';

            beforeEach(function(done) {
                if (!form) {
                    form = Ext.create('BasiGX.view.form.AddWms', {
                        renderTo: Ext.getBody()
                    });
                }
                form.down('[name="url"]').setValue('/resources/ows/service-1.3.0.xml');
                form.down('[name="requestLayersBtn"]').click();
                window.setTimeout(function() {
                    done();
                }, 50);
            });

            afterEach(function() {
                if (form) {
                    form.destroy();
                    form = null;
                }
            });

            it('removes checkboxes', function(done) {
                var checkboxes = form.query(selPrefix + 'checkbox');
                expect(checkboxes.length > 0).to.be(true);
                form.down('[name="resetFormBtn"]').click();
                window.setTimeout(function() {
                    checkboxes = form.query(selPrefix + 'checkbox');
                    expect(checkboxes.length).to.be(0);
                    done();
                }, 50);
            });

            it('removes add checked layers button', function(done) {
                var btn = form.down('[name="add-checked-layers"]');
                expect(btn).to.be.ok();
                form.down('[name="resetFormBtn"]').click();
                window.setTimeout(function() {
                    btn = form.down('[name="add-checked-layers"]');
                    expect(btn).to.be(null);
                    done();
                }, 50);
            });

            it('resets entered URL to default', function(done) {
                var urlField = form.down('[name="url"]');
                expect(urlField.getValue()).to.be.ok();
                form.down('[name="resetFormBtn"]').click();
                window.setTimeout(function() {
                    urlField = form.down('[name="url"]');
                    expect(urlField.getValue()).to.be(form.getDefaultUrl());
                    done();
                }, 50);
            });
        });
    });

    describe('Methods', function() {
        var form = null;
        beforeEach(function() {
            form = Ext.create('BasiGX.view.form.AddWms', {
                renderTo: Ext.getBody()
            });
        });
        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
        });
        describe('responseStatusToErrorMsgKey', function() {
            it('returns a key for CORS status', function() {
                var exp = 'msgCorsMisconfiguration';
                expect(form.responseStatusToErrorMsgKey(0)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('0')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for unauthorized error status', function() {
                var exp = 'msgUnauthorized';
                expect(form.responseStatusToErrorMsgKey(401)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('401')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for forbidded error status', function() {
                var exp = 'msgForbidden';
                expect(form.responseStatusToErrorMsgKey(403)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('403')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for file not found error status', function() {
                var exp = 'msgFileNotFound';
                expect(form.responseStatusToErrorMsgKey(404)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('404')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for too many requests error status', function() {
                var exp = 'msgTooManyRequests';
                expect(form.responseStatusToErrorMsgKey(429)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('429')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for service unavailable error status', function() {
                var exp = 'msgServiceUnavailable';
                expect(form.responseStatusToErrorMsgKey(503)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('503')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns a key for gateway timeout error status', function() {
                var exp = 'msgGatewayTimeOut';
                expect(form.responseStatusToErrorMsgKey(504)).to.be(exp);
                expect(form.responseStatusToErrorMsgKey('504')).to.be(exp);
                expect(form.getViewModel().get(exp)).to.be.ok();
            });
            it('returns null for unexpected status', function() {
                var exp = null;
                var checks = [
                    -1, 'humpty', false, NaN, [], {}, function() { }
                ];
                Ext.each(checks, function(check) {
                    expect(form.responseStatusToErrorMsgKey(check)).to.be(exp);
                    expect(form.responseStatusToErrorMsgKey('' + check)).to.be(exp);
                });
            });
        });
        describe('responseStatusToErrorMsgKey', function() {
            it('returns a generic key for client error status', function() {
                var exp = 'msgClientError';
                var checks = [
                    400, 410, 450, 465, 499
                ];
                Ext.each(checks, function(check) {
                    expect(form.responseStatusToErrorMsgKey(check)).to.be(exp);
                    expect(form.responseStatusToErrorMsgKey('' + check)).to.be(exp);
                    expect(form.getViewModel().get(exp)).to.be.ok();
                });
            });
        });
        describe('responseStatusToErrorMsgKey', function() {
            it('returns a generic key for server error status', function() {
                var exp = 'msgServerError';
                var checks = [
                    500, 510, 550, 565, 664, 799
                ];
                Ext.each(checks, function(check) {
                    expect(form.responseStatusToErrorMsgKey(check)).to.be(exp);
                    expect(form.responseStatusToErrorMsgKey('' + check)).to.be(exp);
                    expect(form.getViewModel().get(exp)).to.be.ok();
                });
            });
        });
    });

    describe('Requests and responses', function() {
        var WMS = 'https://wms.example.com/wms';
        var form;
        var warnStub;
        var ajaxStub;
        var testObjs;
        var mapCmpStub;

        var SE_REPORT = '<?xml version="1.0" encoding="UTF-8"?>' +
            '<ServiceExceptionReport version="1.3.0">' +
            '<ServiceException code="InvalidFormat">Bad format' +
            '</ServiceException>' +
            '<ServiceException>Second problem</ServiceException>' +
            '</ServiceExceptionReport>';

        /**
         * Creates the form, rendered to the body.
         *
         * @param {Object} cfg Additional config.
         */
        function createForm(cfg) {
            form = Ext.create('BasiGX.view.form.AddWms', Ext.apply({
                renderTo: Ext.getBody(),
                defaultUrl: WMS
            }, cfg));
        }

        /**
         * Returns the checkboxes for the available layers.
         *
         * @return {Ext.form.field.Checkbox[]} The checkboxes.
         */
        function getCheckboxes() {
            return form.query('[name=fs-available-layers] checkbox');
        }

        /**
         * Fills the available layers fieldset with three layers.
         *
         * @return {ol.layer.Tile[]} The layers.
         */
        function fillThree() {
            var layers = Ext.Array.map(['a', 'b', 'c'], function(name) {
                return new ol.layer.Tile({name: name});
            });
            form.fillAvailableLayersFieldset(layers);
            return layers;
        }

        /**
         * Returns a minimal parsed capabilities object.
         *
         * @param {String} version The WMS version.
         * @param {Array} layers The layers.
         * @return {Object} The capabilities object.
         */
        function makeCaps(version, layers) {
            return {
                version: version,
                Capability: {
                    Request: {
                        GetMap: {
                            DCPType: [{HTTP: {Get: {OnlineResource: WMS}}}]
                        }
                    },
                    Layer: {
                        CRS: ['EPSG:3857'],
                        Layer: layers
                    }
                }
            };
        }

        beforeEach(function() {
            warnStub = sinon.stub(BasiGX, 'warn');
            ajaxStub = sinon.stub(Ext.Ajax, 'request');
            testObjs = TestUtil.setupTestObjects();
            mapCmpStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
        });

        afterEach(function() {
            if (form) {
                form.destroy();
                form = null;
            }
            warnStub.restore();
            ajaxStub.restore();
            mapCmpStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('#requestGetCapabilities', function() {
            it('does nothing if the form is invalid', function() {
                createForm();
                form.down('textfield[name=url]').setValue('');
                form.requestGetCapabilities();
                expect(ajaxStub.called).to.be(false);
            });

            it('requests the selected version', function() {
                createForm();
                form.down('#v111-radio').setValue(true);
                form.requestGetCapabilities();
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be(WMS);
                expect(opts.method).to.be('GET');
                expect(opts.params).to.eql({
                    REQUEST: 'GetCapabilities',
                    SERVICE: 'WMS',
                    VERSION: '1.1.1'
                });
                expect(opts.success).to.be(form.onGetCapabilitiesSuccess);
                expect(opts.failure).to.be(form.onGetCapabilitiesFailure);
                expect(opts.scope).to.be(form);
            });

            it('respects proxyUrl and wmsBaseUrls', function() {
                createForm({
                    proxyUrl: 'https://proxy.example.com/?url=',
                    wmsBaseUrls: [WMS, 'https://other.example.com/wms']
                });
                form.requestGetCapabilities();
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be('https://proxy.example.com/?url=' + WMS);
            });

            it('tries all versions when autodetecting', function() {
                createForm({autoDetectVersion: true});
                form.requestGetCapabilities();
                form.requestGetCapabilities();
                expect(ajaxStub.callCount).to.be(2);
                expect(ajaxStub.firstCall.args[0].params.VERSION)
                    .to.be('1.3.0');
                expect(ajaxStub.secondCall.args[0].params.VERSION)
                    .to.be('1.1.1');
                expect(form.triedVersions).to.eql(['1.3.0', '1.1.1']);
                // all versions tried
                form.requestGetCapabilities();
                expect(ajaxStub.callCount).to.be(2);
                expect(warnStub.callCount).to.be(1);
                expect(warnStub.firstCall.args[0]).to.contain(
                    form.getViewModel().get('errorRequestFailed')
                );
            });
        });

        describe('#onGetCapabilitiesSuccess', function() {
            it('treats exception reports as failure', function() {
                createForm();
                var failStub = sinon.stub(form, 'onGetCapabilitiesFailure');
                var response = {status: 200, responseText: SE_REPORT};
                form.onGetCapabilitiesSuccess(response);
                expect(failStub.calledWith(response)).to.be(true);
                failStub.restore();
            });

            it('warns if unparseable with the last version', function() {
                createForm();
                form.triedVersions = ['1.3.0', '1.1.1'];
                sinon.stub(form.parser, 'read').throws(new Error('x'));
                form.onGetCapabilitiesSuccess({responseText: 'foo'});
                expect(warnStub.firstCall.args[0]).to.be(
                    form.getViewModel().get('errorCouldntParseResponse')
                );
            });

            it('tries the next version if unparseable', function() {
                createForm();
                form.triedVersions = ['1.3.0'];
                sinon.stub(form.parser, 'read').throws(new Error('x'));
                var reqStub = sinon.stub(form, 'requestGetCapabilities');
                form.onGetCapabilitiesSuccess({responseText: 'foo'});
                expect(reqStub.callCount).to.be(1);
                expect(warnStub.called).to.be(false);
                reqStub.restore();
            });

            it('warns if incompatible with the last version', function() {
                createForm();
                form.triedVersions = ['1.3.0', '1.1.1'];
                sinon.stub(form.parser, 'read').returns({version: '1.0.0'});
                form.onGetCapabilitiesSuccess({responseText: 'foo'});
                expect(warnStub.firstCall.args[0]).to.be(
                    form.getViewModel().get('errorIncompatibleWMS')
                );
            });

            it('tries the next version if incompatible', function() {
                createForm();
                form.triedVersions = ['1.3.0'];
                sinon.stub(form.parser, 'read').returns({version: '1.0.0'});
                var reqStub = sinon.stub(form, 'requestGetCapabilities');
                form.onGetCapabilitiesSuccess({responseText: 'foo'});
                expect(reqStub.callCount).to.be(1);
                reqStub.restore();
            });
        });

        describe('#onGetCapabilitiesFailure', function() {
            it('warns with exception details', function() {
                createForm();
                form.onGetCapabilitiesFailure({
                    status: 200,
                    responseText: SE_REPORT
                });
                expect(form.lastErrorMsgKey).to.be('msgServiceException');
                var msg = warnStub.firstCall.args[0];
                var vm = form.getViewModel();
                expect(msg).to.contain(vm.get('errorRequestFailed'));
                expect(msg).to.contain(vm.get('msgServiceException'));
                expect(msg).to.contain(
                    '<ul><li>Bad format</li><li>Second problem</li></ul>'
                );
            });

            it('detects timeouts', function() {
                createForm();
                form.onGetCapabilitiesFailure({status: 0, timedout: true});
                expect(form.lastErrorMsgKey).to.be('msgRequestTimedOut');
                expect(warnStub.firstCall.args[0]).to.contain(
                    form.getViewModel().get('msgRequestTimedOut')
                );
            });

            it('tries another version when autodetecting', function() {
                createForm({autoDetectVersion: true});
                var reqStub = sinon.stub(form, 'requestGetCapabilities');
                form.onGetCapabilitiesFailure({status: 500});
                expect(form.lastErrorMsgKey).to.be('msgServerError');
                expect(reqStub.callCount).to.be(1);
                expect(warnStub.called).to.be(false);
                reqStub.restore();
            });
        });

        describe('helpers', function() {
            it('detects exception reports', function() {
                createForm();
                expect(form.isServiceExceptionReport('')).to.be(false);
                expect(form.isServiceExceptionReport(undefined)).to.be(false);
                expect(form.isServiceExceptionReport('<WMS_Capabilities/>'))
                    .to.be(false);
                expect(form.isServiceExceptionReport(SE_REPORT)).to.be(true);
            });

            it('handles unparseable exception reports', function() {
                createForm();
                var parseStub = sinon.stub(
                    window.DOMParser.prototype, 'parseFromString'
                ).throws(new Error('broken'));
                var logStub = sinon.stub(Ext.Logger, 'warn');
                var details = form.exceptionDetailsFromReport(SE_REPORT);
                parseStub.restore();
                logStub.restore();
                expect(details).to.eql([]);
                expect(logStub.callCount).to.be(1);
            });

            it('skips layers in unsupported CRS (1.3.0)', function() {
                createForm();
                var got = form.getOlLayer({Name: 'x'}, '1.3.0', 'EPSG:3857',
                    WMS, ['EPSG:4326']);
                expect(got).to.be(undefined);
            });

            it('creates a configured tile layer', function() {
                createForm();
                var capLayer = {
                    Name: 'roads',
                    Title: 'Roads',
                    queryable: true,
                    Style: [{
                        Name: 'fancy',
                        LegendURL: [{OnlineResource: 'http://l.example/x'}]
                    }],
                    BoundingBox: [
                        {crs: 'EPSG:4326', extent: [1, 2, 3, 4]},
                        {crs: 'CRS:84', extent: [5, 6, 7, 8]}
                    ]
                };
                var layer = form.getOlLayer(capLayer, '1.3.0', 'EPSG:3857',
                    WMS, ['EPSG:3857']);
                expect(layer).to.be.an(ol.layer.Tile);
                expect(layer.get('name')).to.be('Roads');
                expect(layer.get('topic')).to.be(true);
                expect(layer.get('queryable')).to.be(true);
                expect(layer.get('legendUrl')).to.be('http://l.example/x');
                expect(layer.get('layerExtent')).to.eql([5, 6, 7, 8]);
                var params = layer.getSource().getParams();
                expect(params.LAYERS).to.be('roads');
                expect(params.STYLES).to.be('fancy');
                expect(params.VERSION).to.be('1.3.0');
                expect(layer.getSource().getUrls()).to.eql([WMS]);
            });

            it('falls back to other bounding boxes', function() {
                createForm();
                var layer = form.getOlLayer({
                    Name: 'a',
                    BoundingBox: [
                        {crs: 'EPSG:3857', extent: [9, 9, 9, 9]},
                        {crs: 'EPSG:4326', extent: [1, 2, 3, 4]}
                    ]
                }, '1.3.0', 'EPSG:3857', WMS, ['EPSG:3857']);
                expect(layer.get('layerExtent')).to.eql([1, 2, 3, 4]);
                expect(layer.getSource().getParams().STYLES).to.be('');
                expect(layer.get('legendUrl')).to.be(null);

                // 1.1.1 bounding boxes have no crs
                layer = form.getOlLayer({
                    Name: 'b',
                    BoundingBox: [{extent: [1, 1, 2, 2]}]
                }, '1.1.1', 'EPSG:3857', WMS, []);
                expect(layer.get('layerExtent')).to.eql([1, 1, 2, 2]);
            });

            it('rejects empty or unsupported capabilities', function() {
                createForm();
                expect(form.isCompatibleCapabilityResponse(null)).to.be(false);
                expect(form.isCompatibleCapabilityResponse(
                    makeCaps('1.0.0', [{Name: 'a'}])
                )).to.be(false);
                // no layer in a supported CRS
                expect(form.isCompatibleCapabilityResponse(
                    makeCaps('1.3.0', [])
                )).to.be(false);
            });

            it('collects sublayers if configured', function() {
                var caps = makeCaps('1.3.0', [{
                    Name: 'parent',
                    Title: 'Parent',
                    Layer: [{
                        Name: 'child',
                        Title: 'Child',
                        Layer: [{Name: 'grandchild', Title: 'Grandchild'}]
                    }, {
                        Name: 'wrongcrs',
                        Title: 'Wrong CRS',
                        CRS: ['EPSG:4326']
                    }]
                }]);
                createForm();
                var names = Ext.Array.map(
                    form.isCompatibleCapabilityResponse(caps),
                    function(l) {
                        return l.get('name');
                    }
                );
                expect(names).to.eql(['Parent']);
                form.destroy();

                createForm({includeSubLayer: true});
                names = Ext.Array.map(
                    form.isCompatibleCapabilityResponse(caps),
                    function(l) {
                        return l.get('name');
                    }
                );
                // CRS are inherited, the map uses EPSG:3857
                expect(names).to.eql(
                    ['Parent', 'Child', 'Grandchild', 'Wrong CRS']
                );
            });
        });

        describe('available layers', function() {
            it('adds check all / uncheck all buttons', function() {
                createForm({hasCheckAllBtn: true, hasUncheckAllBtn: true});
                fillThree();
                var checkAll = form.down('[name=check-all-layers]');
                var uncheckAll = form.down('[name=uncheck-all-layers]');
                checkAll.handler.call(checkAll.scope);
                Ext.each(getCheckboxes(), function(cb) {
                    expect(cb.getValue()).to.be(true);
                });
                form.updateControlToolbarState();
                expect(checkAll.isDisabled()).to.be(true);
                expect(uncheckAll.isDisabled()).to.be(false);
                uncheckAll.handler.call(uncheckAll.scope);
                Ext.each(getCheckboxes(), function(cb) {
                    expect(cb.getValue()).to.be(false);
                });
                form.updateControlToolbarState();
                expect(checkAll.isDisabled()).to.be(false);
                expect(uncheckAll.isDisabled()).to.be(true);
            });

            it('adds the checked layers to the map', function() {
                createForm({hasCheckAllBtn: true, hasUncheckAllBtn: true});
                var layers = fillThree();
                var cbs = getCheckboxes();
                cbs[0].setValue(true);
                cbs[2].setValue(true);
                var beforeSpy = sinon.spy();
                var afterSpy = sinon.spy();
                form.on('beforewmsadd', beforeSpy);
                form.on('wmsadd', afterSpy);
                form.addCheckedLayers();
                var mapLayers = testObjs.map.getLayers().getArray();
                expect(mapLayers).to.contain(layers[0]);
                expect(mapLayers).to.not.contain(layers[1]);
                expect(mapLayers).to.contain(layers[2]);
                expect(beforeSpy.callCount).to.be(2);
                expect(afterSpy.secondCall.args[0]).to.be(layers[2]);
                expect(cbs[0].isDisabled()).to.be(true);

                // add the last one, everything should be disabled
                cbs[1].setValue(true);
                form.addCheckedLayers();
                Ext.each(['check-all-layers', 'uncheck-all-layers',
                    'add-checked-layers'], function(name) {
                    expect(form.down('[name=' + name + ']').isDisabled())
                        .to.be(true);
                });
            });
        });
    });
});
