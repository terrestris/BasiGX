
Ext.Loader.syncRequire(['BasiGX.plugin.HoverClick']);

describe('BasiGX.plugin.HoverClick', function() {

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.plugin.HoverClick).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var plugin = Ext.create('BasiGX.plugin.HoverClick');
            expect(plugin).to.be.a(BasiGX.plugin.HoverClick);
        });
    });

    describe('Static properties', function() {
        describe('they are defined for the base plugin', function() {
            it('works for #LAYER_CLICKABLE_PROPERTY_NAME', function () {
                var prop = BasiGX.plugin.HoverClick.LAYER_CLICKABLE_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
            });
        });
        describe('they are inherited for subclasses', function() {
            var ParentClass = BasiGX.plugin.HoverClick;
            var ExtendedClass = null;
            beforeEach(function() {
                ExtendedClass = Ext.define('TestExtendHover', {
                    extend: 'BasiGX.plugin.HoverClick',
                    alias: 'plugin.test-extend-hoverclick',
                    pluginId: 'test-hoverClick'
                });
            });
            afterEach(function() {
                Ext.undefine('TestExtendHover');
                ExtendedClass = null;
            });
            it('works for #LAYER_CLICKABLE_PROPERTY_NAME', function() {
                var originalProp = ParentClass.LAYER_CLICKABLE_PROPERTY_NAME;
                var prop = ExtendedClass.LAYER_CLICKABLE_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
                expect(prop).to.be(originalProp);
            });
        });
        describe('they can be overridden for subclasses', function() {
            var ParentClass = BasiGX.plugin.HoverClick;
            var ExtendedClass = null;
            beforeEach(function() {
                ExtendedClass = Ext.define('TestExtendHover', {
                    extend: 'BasiGX.plugin.HoverClick',
                    alias: 'plugin.test-extend-hoverclick',
                    pluginId: 'test-hoverClick',
                    inheritableStatics: {
                        LAYER_CLICKABLE_PROPERTY_NAME: 'a'
                    }
                });
            });
            afterEach(function() {
                Ext.undefine('TestExtendHover');
                ExtendedClass = null;
            });
            it('works for #LAYER_CLICKABLE_PROPERTY_NAME', function() {
                var originalProp = ParentClass.LAYER_CLICKABLE_PROPERTY_NAME;
                var prop = ExtendedClass.LAYER_CLICKABLE_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
                expect(prop).to.not.be(originalProp);
                expect(prop).to.be('a');
            });
        });
    });

    describe('Usage as plugin for BasiGX.view.component.Map', function() {
        var plugin;
        var mapComponent;
        var testObjs;
        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapComponentOpts: {plugins: ['hoverClick']}
            });
            mapComponent = testObjs.mapComponent;
            plugin = mapComponent.getPlugin('hoverClick');
        });
        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });
        it('creates an instance by pluginId', function() {
            expect(plugin).to.be.a(BasiGX.plugin.HoverClick);
        });
        it('sets the component as member in plugin', function() {
            expect(plugin.getCmp()).to.be(mapComponent);
        });
    });

    describe('Configuration options', function() {
        var plugin;
        var mapComponent;
        var testObjs;
        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapComponentOpts: {plugins: ['hoverClick']}
            });
            mapComponent = testObjs.mapComponent;
            plugin = mapComponent.getPlugin('hoverClick');
        });
        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('sane defaults', function() {
            it('has hoverable set to true', function() {
                expect(plugin.getHoverable()).to.be(true);
            });
            it('has clickable set to true', function() {
                expect(plugin.getClickable()).to.be(true);
            });
        });
        describe('defaults are changeable', function() {
            var mapComponentConfigured;
            var pluginConfigured;
            var testObjs2;

            beforeEach(function() {
                testObjs2 = TestUtil.setupTestObjects({
                    mapComponentOpts: {
                        plugins: {
                            ptype: 'hoverClick',
                            hoverable: false,
                            clickable: false
                        }
                    }
                });
                mapComponentConfigured = testObjs2.mapComponent;
                pluginConfigured = mapComponentConfigured.getPlugin('hoverClick');
            });
            afterEach(function() {
                TestUtil.teardownTestObjects(testObjs2);
            });

            it('has hoverable set to false', function() {
                expect(pluginConfigured.getHoverable()).to.be(false);
            });
            it('has clickable set to false', function() {
                expect(pluginConfigured.getClickable()).to.be(false);
            });

        });
    });


    describe('Behaviour', function() {
        var plugin;
        var mapComponent;
        var map;
        var testObjs;

        /**
         * Creates the test objects with a hoverClick plugin.
         *
         * @param {Object} pluginCfg Additional plugin config.
         */
        function setup(pluginCfg) {
            testObjs = TestUtil.setupTestObjects({
                mapComponentOpts: {
                    plugins: Ext.apply({ptype: 'hoverClick'}, pluginCfg)
                }
            });
            mapComponent = testObjs.mapComponent;
            map = testObjs.map;
            map.getView().setResolution(10);
            plugin = mapComponent.getPlugin('hoverClick');
        }

        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('#init', function() {
            it('registers hover and click listeners by default', function() {
                setup();
                expect(plugin.getHoverVectorLayerInteraction()).to.be.an(
                    ol.interaction.Select
                );
                expect(map.hasListener('click')).to.be(true);
                expect(mapComponent.hasListener('pointerrest')).to.be(true);
                expect(mapComponent.hasListener('pointerrestout')).to.be(true);
            });
            it('does not listen to pointerrest if not hoverable', function() {
                setup({hoverable: false});
                expect(mapComponent.hasListener('pointerrest')).to.be(false);
            });
            it('neither adds interaction nor click listener if not ' +
                'clickable', function() {
                setup({clickable: false});
                expect(plugin.getHoverVectorLayerInteraction()).to.be(null);
                expect(map.hasListener('click')).to.be(false);
            });
            it('does not listen to clicks if click is not active', function() {
                setup({clickActive: false});
                expect(map.hasListener('click')).to.be(false);
            });
        });

        describe('#addHoverVectorLayerInteraction', function() {
            it('only selects clickable features', function() {
                setup();
                var interaction = plugin.getHoverVectorLayerInteraction();
                var filter = interaction.filter_;
                expect(filter).to.be(plugin.filterClickableFeatures);
                var feat = new ol.Feature();
                feat.isClickable = true;
                expect(filter(feat)).to.be(true);
                feat.isClickable = false;
                expect(filter(feat)).to.be(false);
            });
            it('listens to select events for origin interaction', function() {
                setup({selectEventOrigin: 'interaction'});
                var interaction = plugin.getHoverVectorLayerInteraction();
                expect(interaction.hasListener('select')).to.be(true);
                // onFeatureClicked is a no-op in this plugin
                var spy = sinon.spy();
                mapComponent.on('hoverfeaturesclick', spy);
                interaction.dispatchEvent({
                    type: 'select',
                    selected: [new ol.Feature()],
                    deselected: []
                });
                expect(spy.called).to.be(false);
            });
            it('does not replace an existing interaction', function() {
                setup();
                var interaction = plugin.getHoverVectorLayerInteraction();
                plugin.addHoverVectorLayerInteraction();
                expect(plugin.getHoverVectorLayerInteraction()).to.be(
                    interaction
                );
            });
        });

        describe('#clickLayerFilter', function() {
            it('accepts clickable and WFSCluster layers only', function() {
                setup();
                expect(plugin.clickLayerFilter(
                    new ol.layer.Vector({clickable: true})
                )).to.be(true);
                expect(plugin.clickLayerFilter(
                    new ol.layer.Vector({type: 'WFSCluster'})
                )).to.be(true);
                expect(plugin.clickLayerFilter(
                    new ol.layer.Vector({hoverable: true})
                )).to.be(false);
            });
        });

        describe('#showHoverFeature', function() {
            it('marks the features as clickable like their layer', function() {
                setup();
                var clickLayer = new ol.layer.Vector({clickable: true});
                var otherLayer = new ol.layer.Vector();
                var f1 = new ol.Feature(new ol.geom.Point([0, 0]));
                var f2 = new ol.Feature();
                plugin.showHoverFeature(clickLayer, [f1], 'EPSG:3857');
                plugin.showHoverFeature(otherLayer, [f2]);
                plugin.showHoverFeature(otherLayer, [f2]);
                expect(f1.isClickable).to.be(true);
                expect(f2.isClickable).to.be(undefined);
                expect(
                    plugin.getHoverVectorLayerSource().getFeatures()
                ).to.have.length(2);
            });
        });

        describe('#onClick', function() {
            var evt;
            var spy;
            beforeEach(function() {
                setup();
                evt = {coordinate: [0, 0], pixel: [10, 10]};
                spy = sinon.spy();
                mapComponent.on('hoverfeaturesclick', spy);
            });

            it('does nothing if click is not active', function() {
                var cleanupSpy = sinon.spy(plugin, 'cleanupHoverArtifacts');
                plugin.setClickActive(false);
                plugin.onClick(evt);
                expect(cleanupSpy.called).to.be(false);
                cleanupSpy.restore();
            });

            it('requests GetFeatureInfo for clickable WMS layers', function() {
                var layer = new ol.layer.Tile({
                    clickable: true,
                    hoverFeaturesRevert: true,
                    source: new ol.source.TileWMS({
                        url: 'http://example.com/wms',
                        params: {LAYERS: 'a'}
                    })
                });
                map.addLayer(layer);
                sinon.stub(layer, 'getData').returns([1, 2, 3, 255]);
                var reqStub = sinon.stub(plugin, 'requestAsynchronously');

                plugin.onClick(evt);

                expect(reqStub.calledOnce).to.be(true);
                expect(reqStub.firstCall.args[0]).to.contain(
                    'INFO_FORMAT=application%2Fjson'
                );
                reqStub.firstCall.args[1]({
                    responseText: JSON.stringify({
                        type: 'FeatureCollection',
                        features: [{
                            type: 'Feature',
                            id: 'a',
                            geometry: {type: 'Point', coordinates: [0, 0]},
                            properties: {}
                        }, {
                            type: 'Feature',
                            id: 'b',
                            geometry: null,
                            properties: {}
                        }]
                    })
                });
                expect(spy.calledOnce).to.be(true);
                var feats = spy.firstCall.args[0];
                expect(feats).to.have.length(2);
                expect(feats[0].getId()).to.be('b');
                expect(feats[1].get('layer')).to.be(layer);
                expect(feats[1].isClickable).to.be(true);
                reqStub.restore();
            });

            it('ignores WFSCluster layers that are not clickable', function() {
                var layer = new ol.layer.Vector({
                    type: 'WFSCluster',
                    source: new ol.source.Vector()
                });
                var transparent = new ol.layer.Vector({
                    clickable: true,
                    source: new ol.source.Vector()
                });
                map.addLayer(layer);
                map.addLayer(transparent);
                sinon.stub(layer, 'getData').returns([1, 2, 3, 255]);
                sinon.stub(transparent, 'getData').returns([1, 2, 3, 0]);
                var ffapStub = sinon.stub(map, 'forEachFeatureAtPixel');
                plugin.onClick(evt);
                expect(ffapStub.called).to.be(false);
                expect(spy.called).to.be(false);
                ffapStub.restore();
            });

            it('fires hoverfeaturesclick for clicked vector features',
                function() {
                    var layer = new ol.layer.Vector({
                        type: 'WFSCluster',
                        clickable: true,
                        source: new ol.source.Vector()
                    });
                    var feat = new ol.Feature(new ol.geom.Point([0, 0]));
                    feat.setId(1);
                    feat.set('layer', layer);
                    var foreign = new ol.Feature();
                    map.addLayer(layer);
                    sinon.stub(layer, 'getData').returns([1, 2, 3, 255]);
                    var ffapStub = sinon.stub(map, 'forEachFeatureAtPixel')
                        .callsFake(function(pixel, cb, opts) {
                            expect(opts.layerFilter(layer)).to.be(true);
                            expect(opts.layerFilter(null)).to.be(false);
                            cb(feat);
                            cb(feat);
                            cb(foreign);
                        });

                    plugin.onClick(evt);

                    expect(spy.callCount).to.be(3);
                    var feats = spy.lastCall.args[0];
                    expect(feats).to.have.length(1);
                    expect(feats[0].getId()).to.be(1);
                    expect(feats[0].isClickable).to.be(true);
                    expect(plugin.currentHoverTarget).to.be(foreign);
                    expect(plugin.getHoverVectorLayer().getStyle()).to.be(
                        plugin.highlightStyleFunction
                    );
                    ffapStub.restore();
                }
            );
        });
    });

});
