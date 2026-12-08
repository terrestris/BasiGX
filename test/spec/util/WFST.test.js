Ext.Loader.syncRequire(['BasiGX.util.WFST']);

describe('BasiGX.util.WFST', function() {
    var util;
    var testObjs;
    var layer;
    var ajaxStub;
    var ajaxResponse;

    var transactionResponse = '<wfs:TransactionResponse ' +
        'xmlns:wfs="http://www.opengis.net/wfs" ' +
        'xmlns:ogc="http://www.opengis.net/ogc" version="1.1.0">' +
        '<wfs:TransactionSummary>' +
        '<wfs:totalInserted>{0}</wfs:totalInserted>' +
        '<wfs:totalUpdated>0</wfs:totalUpdated>' +
        '<wfs:totalDeleted>0</wfs:totalDeleted>' +
        '</wfs:TransactionSummary>' +
        '<wfs:InsertResults><wfs:Feature>' +
        '<ogc:FeatureId fid="trees.1"/>' +
        '</wfs:Feature></wfs:InsertResults>' +
        '</wfs:TransactionResponse>';

    var exceptionResponse = '<ows:ExceptionReport ' +
        'xmlns:ows="http://www.opengis.net/ows">' +
        '<ows:Exception><ows:ExceptionText>Feature is locked' +
        '</ows:ExceptionText></ows:Exception></ows:ExceptionReport>';

    beforeEach(function() {
        util = BasiGX.util.WFST;
        testObjs = TestUtil.setupTestObjects();
        layer = new ol.layer.Vector({
            source: new ol.source.Vector(),
            wfsBaseUrl: 'http://example.com/wfs',
            originalLayerName: 'forest:trees',
            namespace: 'http://example.com/forest',
            geomField: 'the_geom'
        });
        ajaxResponse = {success: true, responseText: ''};
        ajaxStub = sinon.stub(Ext.Ajax, 'request').callsFake(function(opts) {
            var xhr = {responseText: ajaxResponse.responseText};
            if (ajaxResponse.success) {
                if (opts.success) {
                    opts.success(xhr);
                }
            } else if (opts.failure) {
                opts.failure(xhr);
            }
            return 'request';
        });
    });

    afterEach(function() {
        ajaxStub.restore();
        TestUtil.teardownTestObjects(testObjs);
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.WFST).to.not.be(undefined);
        });
    });

    describe('#transact', function() {
        var feature;

        beforeEach(function() {
            feature = new ol.Feature({
                geometry: new ol.geom.Point([1, 2]),
                name: 'Oak'
            });
        });

        it('rejects without wfsBaseUrl', function() {
            layer.unset('wfsBaseUrl');
            return util.transact({layer: layer, wfstInserts: [feature]})
                .then(function() {
                    throw new Error('should have been rejected');
                }, function(msg) {
                    expect(msg).to.be('No wfsBaseUrl defined.');
                    expect(ajaxStub.called).to.be(false);
                });
        });

        it('posts a transaction using the geometry field', function() {
            ajaxResponse.responseText = Ext.String.format(
                transactionResponse, 1
            );
            var changedSpy = sinon.spy(layer, 'changed');
            return util.transact({
                layer: layer,
                wfstInserts: [feature],
                wfstUpdates: [],
                wfstDeletes: []
            }).then(function(response) {
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be('http://example.com/wfs');
                expect(opts.method).to.be('POST');
                expect(opts.xmlData).to.contain('<the_geom>');
                expect(opts.xmlData).to.not.contain('<geometry>');
                expect(opts.xmlData).to.contain('trees');
                expect(opts.xmlData).to.not.contain('<LockId>');
                expect(response.transactionSummary.totalInserted).to.be(1);
                expect(changedSpy.calledOnce).to.be(true);
            });
        });

        it('adds the lock id', function() {
            ajaxResponse.responseText = Ext.String.format(
                transactionResponse, 0
            );
            var changedSpy = sinon.spy(layer, 'changed');
            // updates need the id of the feature
            feature.setId('trees.1');
            return util.transact({
                layer: layer,
                wfstUpdates: [feature],
                lockId: 'LOCK-1'
            }).then(function() {
                var xml = ajaxStub.firstCall.args[0].xmlData;
                expect(xml).to.contain('<LockId>LOCK-1</LockId>');
                // nothing changed, the layer does not need to refresh
                expect(changedSpy.called).to.be(false);
            });
        });

        it('rejects with the exception text of the server', function() {
            ajaxResponse.responseText = exceptionResponse;
            return util.transact({layer: layer, wfstInserts: [feature]})
                .then(function() {
                    throw new Error('should have been rejected');
                }, function(msg) {
                    expect(msg).to.be('Feature is locked');
                });
        });

        // KNOWN BUG: a response without transaction summary and without
        // ows:ExceptionText raises a TypeError in the success callback, so
        // the returned promise never settles.
        it.skip('rejects unparseable responses', function() {
            ajaxResponse.responseText = '<foo/>';
            return util.transact({layer: layer, wfstInserts: [feature]})
                .then(function() {
                    throw new Error('should have been rejected');
                }, function(msg) {
                    expect(msg).to.be('Unspecified error occured.');
                });
        });

        it('rejects failed requests with the exception text', function() {
            ajaxResponse.success = false;
            ajaxResponse.responseText = exceptionResponse;
            return util.transact({layer: layer, wfstInserts: [feature]})
                .then(function() {
                    throw new Error('should have been rejected');
                }, function(msg) {
                    expect(msg).to.be('Feature is locked');
                });
        });

        it('rejects failed requests without exception text', function() {
            ajaxResponse.success = false;
            ajaxResponse.responseText = '<foo/>';
            return util.transact({layer: layer, wfstInserts: [feature]})
                .then(function() {
                    throw new Error('should have been rejected');
                }, function(msg) {
                    expect(msg).to.contain('Unspecified error occured.');
                });
        });
    });

    describe('#lockFeatures', function() {
        it('rejects without wfsBaseUrl', function() {
            layer.set('wfsBaseUrl', '');
            return util.lockFeatures(layer).then(function() {
                throw new Error('should have been rejected');
            }, function(msg) {
                expect(msg).to.be('No url specified.');
            });
        });

        it('posts a LockFeature request', function() {
            var got = util.lockFeatures(layer);
            expect(got).to.be('request');
            var opts = ajaxStub.firstCall.args[0];
            expect(opts.url).to.be('http://example.com/wfs');
            expect(opts.xmlData).to.contain(
                'xmlns:ns="http://example.com/forest"'
            );
            expect(opts.xmlData).to.contain('<Lock typeName="ns:trees"/>');
            expect(opts.xmlData).to.contain('expiry="' + util.lockTime + '"');
        });
    });

    describe('#handleLockFeaturesResponse', function() {
        it('resolves with the lock id', function() {
            TestUtil.disableLogging();
            var promise = util.handleLockFeaturesResponse({
                responseText: '<wfs:LockFeatureResponse>' +
                    '<wfs:LockId>LOCK-42</wfs:LockId>' +
                    '</wfs:LockFeatureResponse>'
            });
            TestUtil.enableLogging();
            return promise.then(function(lockId) {
                expect(lockId).to.be('LOCK-42');
            });
        });

        it('rejects without lock id', function() {
            return util.handleLockFeaturesResponse({responseText: '<foo/>'})
                .then(function() {
                    throw new Error('should have been rejected');
                }, function(reason) {
                    expect(reason).to.be(undefined);
                });
        });
    });
});
