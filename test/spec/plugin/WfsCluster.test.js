Ext.Loader.syncRequire(['BasiGX.plugin.WfsCluster']);

describe('BasiGX.plugin.WfsCluster', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.plugin.WfsCluster).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var plugin = Ext.create('BasiGX.plugin.WfsCluster');
            expect(plugin).to.be.a(BasiGX.plugin.WfsCluster);
        });
    });
    describe('Usage as plugin for BasiGX.view.component.Map', function() {
        var plugin;
        var mapComponent;
        var clusterLayerConf;
        var layer;
        var testObjs;
        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    projection: 'EPSG:3857'
                },
                mapComponentOpts: {
                    plugins: ['wfscluster']
                }
            });
            clusterLayerConf = {
                type: 'WFSCluster',
                layers: 'test',
                url: 'http://test.com'
            };
            mapComponent = testObjs.mapComponent;
            BasiGX.util.ConfigParser.map = testObjs.map;
            layer = BasiGX.util.ConfigParser.createLayer(clusterLayerConf);
            testObjs.map.addLayer(layer);
            plugin = mapComponent.getPlugin('wfscluster');
        });
        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });
        it('creates an instance by pluginId', function() {
            expect(plugin).to.be.a(BasiGX.plugin.WfsCluster);
        });
        it('sets the component as member in plugin', function() {
            expect(plugin.getCmp()).to.be(mapComponent);
        });
        it('can prepare clusterlayers', function() {
            expect(plugin.setUpClusterLayers).withArgs(mapComponent).
                to.not.throwException();
            expect(plugin.setUpClusterLayers).to.throwException();
        });
        it('sets a defaut cluster style on the layer', function() {
            plugin.setUpClusterLayers(mapComponent);
            expect(layer.getStyle()).to.be.a('function');
            expect(layer.getStyle()).to.eql(plugin.clusterStyleFunction);
        });
        it('registers and calls a visibilityListener on the layer', function() {

            var loadCount = 0;
            layer.setVisible(false);

            plugin.loadClusterFeatures = function() {
                loadCount++;
            };
            plugin.setUpClusterLayers(mapComponent);
            layer.setVisible(true);
            expect(loadCount).to.not.be(0);
        });

        it('registers and calls a moveend listener on map', function() {
            var loadCount = 0;
            plugin.loadClusterFeatures = function() {
                loadCount++;
            };
            plugin.setUpClusterLayers(mapComponent);
            testObjs.map.dispatchEvent('moveend');
            expect(loadCount).to.not.be(0);
        });
        it('uses the olStyle of the layer if configured', function() {
            var style = new ol.style.Style();
            layer.set('olStyle', style);
            plugin.setUpClusterLayers(mapComponent);
            expect(layer.getStyle()).to.be(style);
        });
    });

    describe('Styling and loading', function() {
        var plugin;
        var testObjs;
        var map;
        var layer;
        var requestStub;

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapComponentOpts: {
                    plugins: ['wfscluster']
                }
            });
            map = testObjs.map;
            plugin = testObjs.mapComponent.getPlugin('wfscluster');
            layer = new ol.layer.Vector({
                name: 'clusterLayer',
                type: 'WFSCluster',
                featureType: 'ns:ft',
                url: 'http://example.com/wfs',
                clusterColorString: 'rgba(1, 2, 3, 1)',
                source: new ol.source.Vector()
            });
            map.addLayer(layer);
            requestStub = sinon.stub(Ext.Ajax, 'request');
        });
        afterEach(function() {
            requestStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('#clusterStyleFunction', function() {
            var getLayerStub;
            beforeEach(function() {
                getLayerStub = sinon.stub(BasiGX.util.Layer, 'getLayerByName')
                    .returns(layer);
            });
            afterEach(function() {
                getLayerStub.restore();
            });

            /**
             * Returns the cluster style for a feature with the given count.
             *
             * @param {number} count The count.
             * @return {ol.style.Style} The style.
             */
            function styleFor(count) {
                var feat = new ol.Feature({count: count});
                feat.setId('clusterLayer.' + count);
                return plugin.clusterStyleFunction(feat)[0];
            }

            it('derives the layer name from the feature id', function() {
                var style = styleFor(2);
                expect(getLayerStub.calledWith('clusterLayer')).to.be(true);
                expect(style.getImage().getFill().getColor()).to.be(
                    'rgba(1, 2, 3, 1)'
                );
                expect(style.getImage().getRadius()).to.be(8);
                expect(style.getText().getText()).to.be('2');
            });
            it('uses the layerName property without id', function() {
                var feat = new ol.Feature({count: 1, layerName: 'other'});
                var style = plugin.clusterStyleFunction(feat)[0];
                expect(getLayerStub.calledWith('other')).to.be(true);
                expect(style.getText().getText()).to.be('');
            });
            it('scales with the count', function() {
                expect(styleFor(11).getImage().getRadius()).to.be(25);
                expect(styleFor(11).getText().getFont()).to.be(
                    'bold 28px Arial'
                );
                expect(styleFor(5).getImage().getRadius()).to.be(10);
                expect(styleFor(5).getText().getFont()).to.be(
                    'bold 13px Arial'
                );
            });
        });

        describe('#loadClusterFeatures', function() {
            var sizeStub;
            beforeEach(function() {
                sizeStub = sinon.stub(map, 'getSize').returns([100, 50]);
                map.getView().setResolution(10);
            });
            afterEach(function() {
                sizeStub.restore();
            });

            it('requests the features of the current extent', function() {
                plugin.loadClusterFeatures([layer]);
                expect(requestStub.calledOnce).to.be(true);
                var url = requestStub.firstCall.args[0].url;
                expect(url).to.contain('http://example.com/wfs?service=WFS');
                expect(url).to.contain('typeName=ns:ft');
                expect(url).to.contain('bbox=-500,-250,500,250');
                expect(url).to.contain('viewParams=resolutioninm:700;');
                expect(url).to.contain('bboxurx:500;bboxury:250');
            });
            it('disables clustering for small resolutions', function() {
                map.getView().setResolution(1);
                plugin.loadClusterFeatures(layer);
                var url = requestStub.firstCall.args[0].url;
                expect(url).to.contain('viewParams=resolutioninm:1;');
            });
            it('replaces the features on success', function() {
                layer.getSource().addFeature(new ol.Feature());
                plugin.loadClusterFeatures([layer]);
                requestStub.firstCall.args[0].success({
                    responseText: JSON.stringify({
                        type: 'FeatureCollection',
                        features: [{
                            type: 'Feature',
                            id: 'clusterLayer.1',
                            geometry: {type: 'Point', coordinates: [1, 2]},
                            properties: {count: 3}
                        }]
                    })
                });
                var feats = layer.getSource().getFeatures();
                expect(feats).to.have.length(1);
                expect(feats[0].getId()).to.be('clusterLayer.1');
            });
            it('logs failures', function() {
                var errorStub = sinon.stub(Ext.log, 'error');
                plugin.loadClusterFeatures([layer]);
                requestStub.firstCall.args[0].failure();
                expect(errorStub.calledOnce).to.be(true);
                errorStub.restore();
            });
            it('skips invisible layers', function() {
                layer.setVisible(false);
                plugin.loadClusterFeatures([layer]);
                expect(requestStub.called).to.be(false);
            });
            it('does nothing without resolution or size', function() {
                sizeStub.returns(undefined);
                plugin.loadClusterFeatures([layer]);
                expect(requestStub.called).to.be(false);
            });
        });
    });
});
