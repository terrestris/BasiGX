Ext.Loader.syncRequire(['BasiGX.util.ArcGISRest']);

describe('BasiGX.util.ArcGISRest', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.ArcGISRest).to.not.be(undefined);
        });
    });

    describe('#isArcGISRestUrl', function() {

        it('returns true, if url is ArcGISRest url', function() {
            var url = 'http://example.com/services';
            var result = BasiGX.util.ArcGISRest.isArcGISRestUrl(url);
            expect(result).to.be(true);
        });

        it('returns false, if url is not ArcGISRest url', function() {
            var url = 'http://example.com/foo';
            var result = BasiGX.util.ArcGISRest.isArcGISRestUrl(url);
            expect(result).to.be(false);
        });
    });

    describe('#getArcGISRestRootUrl', function() {

        it('returns the original url, if url is root url', function() {
            var url = 'http://example.com/services';
            var result = BasiGX.util.ArcGISRest.getArcGISRestRootUrl(url);
            expect(result).to.equal(url);
        });

        it('returns the root url, if url is folder url', function() {
            var rootUrl = 'http://example.com/services';
            var url = rootUrl + '/someFolder/MapServer';
            var result = BasiGX.util.ArcGISRest.getArcGISRestRootUrl(url);
            expect(result).to.equal(rootUrl);
        });

        it('returns undefined, if url is not ArcGISRest url', function() {
            var url = 'http://example.com/foo/bar';
            var result = BasiGX.util.ArcGISRest.getArcGISRestRootUrl(url);
            expect(result).to.be(undefined);
        });
    });

    describe('#createFeatureServerUrl', function() {

        it('returns the featureServer url', function() {
            var serviceUrl = 'http://example.com/services';
            var featureServerName = 'foo';
            var url = serviceUrl + '/' + featureServerName + '/FeatureServer';
            var result = BasiGX.util.ArcGISRest.createFeatureServerUrl(
                serviceUrl, featureServerName);
            expect(result).to.equal(url);
        });

        it('returns the featureServer url with a specified format', function() {
            var serviceUrl = 'http://example.com/services';
            var featureServerName = 'foo';
            var format = 'bar';
            var url = serviceUrl + '/' + featureServerName + '/FeatureServer?f=' + format;
            var result = BasiGX.util.ArcGISRest.createFeatureServerUrl(
                serviceUrl, featureServerName, format);
            expect(result).to.equal(url);
        });
    });

    describe('#createFeatureServerQueryUrl', function() {

        it('returns the featureServer query url', function() {
            var serviceUrl = 'http://example.com/services/foo/FeatureServer';
            var layerId = 0;
            var url = serviceUrl + '/' + layerId + '/query?where='+ encodeURIComponent('1=1');
            var result = BasiGX.util.ArcGISRest.createFeatureServerQueryUrl(
                serviceUrl, layerId);
            expect(result).to.equal(url);
        });

        it('returns the featureServer url with a specified format', function() {
            var serviceUrl = 'http://example.com/services/foo/FeatureServer';
            var layerId = 0;
            var format = 'bar';
            var url = serviceUrl + '/' + layerId + '/query' +
                '?f=' + format + '&where=' + encodeURIComponent('1=1');
            var result = BasiGX.util.ArcGISRest.createFeatureServerQueryUrl(
                serviceUrl, layerId, format);
            expect(result).to.equal(url);
        });

        it('returns the featureServer url with a specified filter', function() {
            var serviceUrl = 'http://example.com/services/foo/FeatureServer';
            var layerId = 0;
            var filter = 'foo=bar';
            var url = serviceUrl + '/' + layerId + '/query' +
                '?where=' + encodeURIComponent(filter);
            var result = BasiGX.util.ArcGISRest.createFeatureServerQueryUrl(
                serviceUrl, layerId, undefined, filter);
            expect(result).to.equal(url);
        });

    });

    describe('Invalid urls', function() {
        it('return undefined for the server urls', function() {
            var util = BasiGX.util.ArcGISRest;
            expect(util.createFeatureServerUrl('http://example.com/foo', 'x'))
                .to.be(undefined);
            expect(util.createFeatureServerQueryUrl(
                'http://example.com/foo', 0)).to.be(undefined);
        });
    });

    describe('#createOlLayerFromArcGISRest', function() {
        var util;
        var ajaxStub;
        var rootUrl = 'http://example.com/services';

        beforeEach(function() {
            util = BasiGX.util.ArcGISRest;
            ajaxStub = sinon.stub(Ext.Ajax, 'request');
            TestUtil.disableLogging();
        });

        afterEach(function() {
            ajaxStub.restore();
            TestUtil.enableLogging();
        });

        /**
         * Lets the stubbed request respond with the given service info.
         *
         * @param {Object} serviceInfo The JSON of the service.
         */
        function respondWith(serviceInfo) {
            ajaxStub.returns(Ext.Promise.resolve({
                responseText: JSON.stringify(serviceInfo)
            }));
        }

        it('rejects invalid urls', function() {
            return util.createOlLayerFromArcGISRest({
                url: 'http://example.com/foo',
                service: {name: 'x', type: 'MapServer'}
            }).then(function() {
                throw new Error('should have been rejected');
            }, function() {
                expect(ajaxStub.called).to.be(false);
            });
        });

        it('creates tile layers for map servers', function() {
            respondWith({spatialReference: {wkid: 3857}});
            return util.createOlLayerFromArcGISRest({
                url: rootUrl,
                service: {name: 'Topo', type: 'MapServer'}
            }, false).then(function(layer) {
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be(rootUrl + '/Topo/MapServer?f=json');
                expect(opts.useDefaultXhrHeader).to.be(false);
                expect(layer).to.be.an(ol.layer.Tile);
                expect(layer.get('name')).to.be('Topo');
                var source = layer.getSource();
                expect(source).to.be.an(ol.source.TileArcGISRest);
                expect(source.getUrls()).to.eql([rootUrl + '/Topo/MapServer']);
                expect(source.getProjection().getCode()).to.be('EPSG:3857');
            });
        });

        it('creates vector layers for feature servers', function() {
            respondWith({spatialReference: {wkid: 4326}});
            return util.createOlLayerFromArcGISRest({
                url: rootUrl,
                service: {name: 'Trees', type: 'FeatureServer'},
                layer: {id: 3, name: 'Oaks'}
            }).then(function(layer) {
                expect(layer).to.be.an(ol.layer.Vector);
                expect(layer.get('name')).to.be('Trees/Oaks');
                var sourceUrl = layer.getSource().getUrl();
                expect(sourceUrl).to.contain('/services/3/query');
                expect(sourceUrl).to.contain('f=json');
                expect(sourceUrl).to.contain('where=1%3D1');
            });
        });

        it('resolves undefined for other service types', function() {
            respondWith({spatialReference: {wkid: 4326}});
            return util.createOlLayerFromArcGISRest({
                url: rootUrl,
                service: {name: 'Geo', type: 'GeocodeServer'}
            }).then(function(layer) {
                expect(layer).to.be(undefined);
            });
        });

        it('resolves undefined if the request fails', function() {
            ajaxStub.returns(Ext.Promise.reject());
            return util.createOlLayerFromArcGISRest({
                url: rootUrl,
                service: {name: 'Topo', type: 'MapServer'}
            }).then(function(layer) {
                expect(layer).to.be(undefined);
            });
        });
    });
});
