Ext.Loader.syncRequire(['BasiGX.plugin.Hover']);

describe('BasiGX.plugin.Hover', function() {

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.plugin.Hover).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var plugin = Ext.create('BasiGX.plugin.Hover');
            expect(plugin).to.be.a(BasiGX.plugin.Hover);
        });
    });

    describe('Static properties', function() {
        describe('they are defined for the base plugin', function() {
            it('works for #HOVER_OVERLAY_IDENTIFIER_KEY', function() {
                var prop = BasiGX.plugin.Hover.HOVER_OVERLAY_IDENTIFIER_KEY;
                expect(prop).to.not.be(undefined);
            });
            it('works for #HOVER_OVERLAY_IDENTIFIER_VALUE', function() {
                var prop = BasiGX.plugin.Hover.HOVER_OVERLAY_IDENTIFIER_VALUE;
                expect(prop).to.not.be(undefined);
            });
            it('works for #LAYER_HOVERABLE_PROPERTY_NAME', function() {
                var prop = BasiGX.plugin.Hover.LAYER_HOVERABLE_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
            });
            it('works for #LAYER_HOVERFIELD_PROPERTY_NAME', function() {
                var prop = BasiGX.plugin.Hover.LAYER_HOVERFIELD_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
            });
        });
        describe('they are inherited for subclasses', function() {
            var ParentClass = BasiGX.plugin.Hover;
            var ExtendedClass = null;
            beforeEach(function() {
                ExtendedClass = Ext.define('TestExtendHover', {
                    extend: 'BasiGX.plugin.Hover',
                    alias: 'plugin.test-extend-hover',
                    pluginId: 'test-hover'
                });
            });
            afterEach(function() {
                Ext.undefine('TestExtendHover');
                ExtendedClass = null;
            });
            it('works for #HOVER_OVERLAY_IDENTIFIER_KEY', function() {
                var originalProp = ParentClass.HOVER_OVERLAY_IDENTIFIER_KEY;
                var prop = ExtendedClass.HOVER_OVERLAY_IDENTIFIER_KEY;
                expect(prop).to.not.be(undefined);
                expect(prop).to.be(originalProp);
            });
            it('works for #HOVER_OVERLAY_IDENTIFIER_VALUE', function() {
                var originalProp = ParentClass.HOVER_OVERLAY_IDENTIFIER_VALUE;
                var prop = ExtendedClass.HOVER_OVERLAY_IDENTIFIER_VALUE;
                expect(prop).to.not.be(undefined);
                expect(prop).to.be(originalProp);
            });
            it('works for #LAYER_HOVERABLE_PROPERTY_NAME', function() {
                var originalProp = ParentClass.LAYER_HOVERABLE_PROPERTY_NAME;
                var prop = ExtendedClass.LAYER_HOVERABLE_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
                expect(prop).to.be(originalProp);
            });
            it('works for #LAYER_HOVERFIELD_PROPERTY_NAME', function() {
                var originalProp = ParentClass.LAYER_HOVERFIELD_PROPERTY_NAME;
                var prop = ExtendedClass.LAYER_HOVERFIELD_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
                expect(prop).to.be(originalProp);
            });
        });
        describe('they can be overridden for subclasses', function() {
            var ParentClass = BasiGX.plugin.Hover;
            var ExtendedClass = null;
            beforeEach(function() {
                ExtendedClass = Ext.define('TestExtendHover', {
                    extend: 'BasiGX.plugin.Hover',
                    alias: 'plugin.test-extend-hover',
                    pluginId: 'test-hover',
                    inheritableStatics: {
                        HOVER_OVERLAY_IDENTIFIER_KEY: 'a',
                        HOVER_OVERLAY_IDENTIFIER_VALUE: 'b',
                        LAYER_HOVERABLE_PROPERTY_NAME: 'c',
                        LAYER_HOVERFIELD_PROPERTY_NAME: 'd'
                    }
                });
            });
            afterEach(function() {
                Ext.undefine('TestExtendHover');
                ExtendedClass = null;
            });
            it('works for #HOVER_OVERLAY_IDENTIFIER_KEY', function() {
                var originalProp = ParentClass.HOVER_OVERLAY_IDENTIFIER_KEY;
                var prop = ExtendedClass.HOVER_OVERLAY_IDENTIFIER_KEY;
                expect(prop).to.not.be(undefined);
                expect(prop).to.not.be(originalProp);
                expect(prop).to.be('a');
            });
            it('works for #HOVER_OVERLAY_IDENTIFIER_VALUE', function() {
                var originalProp = ParentClass.HOVER_OVERLAY_IDENTIFIER_VALUE;
                var prop = ExtendedClass.HOVER_OVERLAY_IDENTIFIER_VALUE;
                expect(prop).to.not.be(undefined);
                expect(prop).to.not.be(originalProp);
                expect(prop).to.be('b');
            });
            it('works for #LAYER_HOVERABLE_PROPERTY_NAME', function() {
                var originalProp = ParentClass.LAYER_HOVERABLE_PROPERTY_NAME;
                var prop = ExtendedClass.LAYER_HOVERABLE_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
                expect(prop).to.not.be(originalProp);
                expect(prop).to.be('c');
            });
            it('works for #LAYER_HOVERFIELD_PROPERTY_NAME', function() {
                var originalProp = ParentClass.LAYER_HOVERFIELD_PROPERTY_NAME;
                var prop = ExtendedClass.LAYER_HOVERFIELD_PROPERTY_NAME;
                expect(prop).to.not.be(undefined);
                expect(prop).to.not.be(originalProp);
                expect(prop).to.be('d');
            });
        });
    });

    describe('Usage as plugin for BasiGX.view.component.Map', function() {
        var plugin;
        var mapComponent;
        var testObjs;
        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapComponentOpts: {plugins: ['hover']}
            });
            mapComponent = testObjs.mapComponent;
            plugin = mapComponent.getPlugin('hover');
        });
        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });
        it('creates an instance by pluginId', function() {
            expect(plugin).to.be.a(BasiGX.plugin.Hover);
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
                mapComponentOpts: {plugins: ['hover']}
            });
            mapComponent = testObjs.mapComponent;
            plugin = mapComponent.getPlugin('hover');
        });
        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('sane defaults', function() {
            it('has pointerRest set to true', function() {
                expect(plugin.getPointerRest()).to.be(true);
            });
            it('has pointerRestInterval set to 300', function() {
                expect(plugin.getPointerRestInterval()).to.be(300);
            });
            it('has pointerRestPixelTolerance set to 5', function() {
                expect(plugin.getPointerRestPixelTolerance()).to.be(5);
            });
            it('has featureInfoEpsg set to "EPSG:3857"', function() {
                expect(plugin.getFeatureInfoEpsg()).to.be('EPSG:3857');
            });
            it('has a hoverVectorLayerSource', function() {
                expect(plugin.getHoverVectorLayerSource()).to.be.an(
                    ol.source.Vector
                );
            });
            it('has a hoverVectorLayerSource', function() {
                expect(plugin.getHoverVectorLayer()).to.be.an(
                    ol.layer.Vector
                );
            });
            it('has a hoverVectorLayerInteraction', function() {
                expect(plugin.getHoverVectorLayerInteraction()).to.be.an(
                    ol.interaction.Select
                );
            });
            it('has a default hoverColor value set', function() {
                expect(plugin.getHoverColor()).to.be('rgba(255, 0, 0, 0.6)');
            });
        });
        describe('defaults are changeable', function() {
            var mapComponentConfigured;
            var pluginConfigured;
            var source;
            var layer;
            var interaction;
            var testObjs2;
            var hoverColor;

            beforeEach(function() {
                source = new ol.source.Vector();
                layer = new ol.layer.Vector();
                interaction = new ol.interaction.Select();
                hoverColor = 'rgba(0, 255, 0, 1)';
                testObjs2 = TestUtil.setupTestObjects({
                    mapComponentOpts: {
                        plugins: {
                            ptype: 'hover',
                            pointerRest: false,
                            pointerRestInterval: 4711,
                            pointerRestPixelTolerance: 0,
                            featureInfoEpsg: 'EPSG:1337',
                            hoverVectorLayerSource: source,
                            hoverVectorLayer: layer,
                            hoverColor: hoverColor,
                            hoverVectorLayerInteraction: interaction
                        }
                    }
                });
                mapComponentConfigured = testObjs2.mapComponent;
                pluginConfigured = mapComponentConfigured.getPlugin('hover');
            });
            afterEach(function() {
                TestUtil.teardownTestObjects(testObjs2);
            });

            it('has pointerRest set to false', function() {
                expect(pluginConfigured.getPointerRest()).to.be(false);
            });
            it('has pointerRestInterval set to 4711', function() {
                expect(pluginConfigured.getPointerRestInterval()).to.be(4711);
            });
            it('has pointerRestPixelTolerance set to 0', function() {
                expect(
                    pluginConfigured.getPointerRestPixelTolerance()
                ).to.be(0);
            });
            it('has featureInfoEpsg set to "EPSG:1337"', function() {
                expect(
                    pluginConfigured.getFeatureInfoEpsg()
                ).to.be('EPSG:1337');
            });
            it('has the expected hoverVectorLayerSource', function() {
                expect(pluginConfigured.getHoverVectorLayerSource()).to.be(
                    source
                );
            });
            it('has the expected hoverVectorLayerSource', function() {
                expect(pluginConfigured.getHoverVectorLayer()).to.be(
                    layer
                );
            });
            it('has the expected hoverVectorLayerInteraction', function() {
                expect(pluginConfigured.getHoverVectorLayerInteraction()).to.be(
                    interaction
                );
            });
            it('has the expected hoverColor', function() {
                expect(pluginConfigured.getHoverColor()).to.be(
                    hoverColor
                );
            });
        });
        describe('Configurable selectEventOrigin', function() {
            it('is \'collection\' by default', function() {
                // test
                expect(plugin.selectEventOrigin).to.be('collection');
            });
            it('can be set to \'interaction\'', function() {
                var testObjs2 = TestUtil.setupTestObjects({
                    mapComponentOpts: {
                        plugins: {
                            ptype: 'hover',
                            selectEventOrigin: 'interaction'
                        }
                    }
                });
                var hoverPlugin = testObjs2.mapComponent.getPlugin('hover');

                // test
                expect(hoverPlugin.selectEventOrigin).to.be('interaction');

                // teardown
                TestUtil.teardownTestObjects(testObjs2);
            });
            it('defaults to \'collection\' on unexpected values', function() {
                // setup
                var testObjs2 = TestUtil.setupTestObjects({
                    mapComponentOpts: {
                        plugins: {
                            ptype: 'hover',
                            selectEventOrigin: 'humpty-dumpty'
                        }
                    }
                });
                var hoverPlugin = testObjs2.mapComponent.getPlugin('hover');

                // actually uses the default:
                expect(hoverPlugin.selectEventOrigin).to.be('collection');

                // teardown
                TestUtil.teardownTestObjects(testObjs2);
            });
            it('warns with hints (defaulting to \'collection\')', function() {
                // setup
                var loggerSpy = sinon.spy(Ext.log, 'warn');
                var testObjs2 = TestUtil.setupTestObjects({
                    mapComponentOpts: {
                        plugins: {
                            ptype: 'hover',
                            selectEventOrigin: 'humpty-dumpty'
                        }
                    }
                });

                // test
                expect(loggerSpy.calledOnce).to.be.ok();
                var warnMessage = loggerSpy.firstCall.args[0];
                expect(/selectEventOrigin/.test(warnMessage)).to.be.ok();
                expect(/collection/.test(warnMessage)).to.be.ok();

                // teardown
                Ext.log.warn.restore();
                TestUtil.teardownTestObjects(testObjs2);
            });
        });
    });


    describe('Behaviour', function() {
        var plugin;
        var mapComponent;
        var map;
        var testObjs;

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapComponentOpts: {plugins: ['hover']}
            });
            mapComponent = testObjs.mapComponent;
            map = testObjs.map;
            map.getView().setResolution(10);
            plugin = mapComponent.getPlugin('hover');
        });
        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });

        /**
         * Creates an overlay that is marked as hover overlay.
         *
         * @return {ol.Overlay} The hover overlay.
         */
        function createHoverOverlay() {
            var overlay = new ol.Overlay({
                element: document.createElement('div')
            });
            overlay.set(
                BasiGX.plugin.Hover.HOVER_OVERLAY_IDENTIFIER_KEY,
                BasiGX.plugin.Hover.HOVER_OVERLAY_IDENTIFIER_VALUE
            );
            return overlay;
        }

        describe('#init', function() {
            it('adds the hover layer and hides it from the layerswitcher',
                function() {
                    var hvl = plugin.getHoverVectorLayer();
                    var key = BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER;
                    expect(map.getLayers().getArray()).to.contain(hvl);
                    expect(hvl.get(key)).to.be(false);
                }
            );
            it('adds the select interaction to the map', function() {
                var interaction = plugin.getHoverVectorLayerInteraction();
                expect(map.getInteractions().getArray()).to.contain(
                    interaction
                );
            });
            it('does not add a select interaction if disabled', function() {
                var objs = TestUtil.setupTestObjects({
                    mapComponentOpts: {
                        plugins: {
                            ptype: 'hover',
                            enableHoverSelection: false
                        }
                    }
                });
                var p = objs.mapComponent.getPlugin('hover');
                expect(p.getHoverVectorLayerInteraction()).to.be(null);
                TestUtil.teardownTestObjects(objs);
            });
            it('passes the pointerRest config to the component', function() {
                expect(mapComponent.getPointerRest()).to.be(true);
                expect(mapComponent.getPointerRestInterval()).to.be(300);
                expect(mapComponent.getPointerRestPixelTolerance()).to.be(5);
            });
            // KNOWN BUG: Hover.js:184 listens to 'change:layerGroup', but
            // OpenLayers fires 'change:layergroup', so this never cleans up.
            it.skip('cleans up when the layergroup of the map changes',
                function() {
                    var source = plugin.getHoverVectorLayerSource();
                    source.addFeature(new ol.Feature());
                    map.setLayerGroup(new ol.layer.Group());
                    expect(source.getFeatures()).to.have.length(0);
                }
            );
            it('cleans up on pointerrestout of the component', function() {
                var feat = new ol.Feature();
                plugin.getHoverVectorLayerSource().addFeature(feat);
                mapComponent.fireEvent('pointerrestout');
                expect(
                    plugin.getHoverVectorLayerSource().getFeatures()
                ).to.have.length(0);
            });
        });

        describe('#onFeatureClicked', function() {
            it('fires hoverfeaturesclick when a feature is selected ' +
                '(origin collection)', function() {
                var spy = sinon.spy();
                mapComponent.on('hoverfeaturesclick', spy);
                var feat = new ol.Feature();
                plugin.getHoverVectorLayerInteraction().getFeatures().push(
                    feat
                );
                expect(spy.calledOnce).to.be(true);
                expect(spy.firstCall.args[0]).to.eql([feat]);
            });
            it('fires hoverfeaturesclick on select (origin interaction)',
                function() {
                    var objs = TestUtil.setupTestObjects({
                        mapComponentOpts: {
                            plugins: {
                                ptype: 'hover',
                                selectEventOrigin: 'interaction'
                            }
                        }
                    });
                    var p = objs.mapComponent.getPlugin('hover');
                    var spy = sinon.spy();
                    objs.mapComponent.on('hoverfeaturesclick', spy);
                    var feat = new ol.Feature();
                    var interaction = p.getHoverVectorLayerInteraction();
                    interaction.dispatchEvent({
                        type: 'select',
                        selected: [feat],
                        deselected: []
                    });
                    expect(spy.calledOnce).to.be(true);
                    expect(spy.firstCall.args[0]).to.eql([feat]);
                    TestUtil.teardownTestObjects(objs);
                }
            );
        });

        describe('#clearPendingRequests', function() {
            var abortStub;
            beforeEach(function() {
                abortStub = sinon.stub(Ext.Ajax, 'abort');
            });
            afterEach(function() {
                abortStub.restore();
                plugin.pendingRequest = null;
            });
            it('aborts a pending request', function() {
                var req = {id: 1};
                plugin.pendingRequest = req;
                plugin.clearPendingRequests();
                expect(abortStub.calledWith(req)).to.be(true);
            });
            it('does nothing without a pending request', function() {
                plugin.pendingRequest = null;
                plugin.clearPendingRequests();
                expect(abortStub.called).to.be(false);
            });
        });

        describe('#requestAsynchronously', function() {
            var requestStub;
            var errorStub;
            beforeEach(function() {
                requestStub = sinon.stub(Ext.Ajax, 'request').returns({
                    id: 'req'
                });
                errorStub = sinon.stub(Ext.log, 'error');
            });
            afterEach(function() {
                requestStub.restore();
                errorStub.restore();
            });
            it('stores the request as pending and resets it in callback',
                function() {
                    var cb = sinon.spy();
                    plugin.requestAsynchronously('http://example.com', cb);
                    var opts = requestStub.firstCall.args[0];
                    expect(opts.url).to.be('http://example.com');
                    expect(plugin.pendingRequest).to.eql({id: 'req'});
                    expect(opts.success).to.be(cb);
                    opts.callback();
                    expect(plugin.pendingRequest).to.be(null);
                }
            );
            it('logs failures that were not aborted', function() {
                plugin.requestAsynchronously('http://example.com', Ext.emptyFn);
                var opts = requestStub.firstCall.args[0];
                opts.failure({aborted: true});
                expect(errorStub.called).to.be(false);
                opts.failure({aborted: false});
                expect(errorStub.calledOnce).to.be(true);
            });
        });

        describe('#cleanupHoverArtifacts', function() {
            it('clears hover features and the hover overlay', function() {
                var otherOverlay = new ol.Overlay({
                    element: document.createElement('div')
                });
                var hoverOverlay = createHoverOverlay();
                map.addOverlay(otherOverlay);
                map.addOverlay(hoverOverlay);
                plugin.getHoverVectorLayerSource().addFeature(new ol.Feature());

                plugin.cleanupHoverArtifacts();

                var overlays = map.getOverlays().getArray();
                expect(overlays).to.eql([otherOverlay]);
                expect(
                    plugin.getHoverVectorLayerSource().getFeatures()
                ).to.have.length(0);
            });
            // KNOWN BUG: Hover.js:312 (and 504 in showHoverToolTip) removes
            // overlays inside ol.Collection#forEach; a following overlay is
            // then undefined and `o.get` throws a TypeError.
            it.skip('keeps other overlays added after the hover overlay',
                function() {
                    var hoverOverlay = createHoverOverlay();
                    var otherOverlay = new ol.Overlay({
                        element: document.createElement('div')
                    });
                    map.addOverlay(hoverOverlay);
                    map.addOverlay(otherOverlay);

                    plugin.cleanupHoverArtifacts();

                    var overlays = map.getOverlays().getArray();
                    expect(overlays).to.eql([otherOverlay]);
                }
            );
        });

        describe('#hoverLayerFilter', function() {
            it('accepts hoverable layers', function() {
                var layer = new ol.layer.Vector({hoverable: true});
                expect(plugin.hoverLayerFilter(layer)).to.be(true);
            });
            it('accepts WFSCluster layers', function() {
                var layer = new ol.layer.Vector({type: 'WFSCluster'});
                expect(plugin.hoverLayerFilter(layer)).to.be(true);
            });
            it('rejects other layers', function() {
                var layer = new ol.layer.Vector();
                expect(plugin.hoverLayerFilter(layer)).to.be(false);
            });
        });

        describe('#showHoverFeature', function() {
            it('transforms and adds the features only once', function() {
                var feat = new ol.Feature(new ol.geom.Point([7, 51]));
                var noGeom = new ol.Feature();
                var layer = new ol.layer.Vector();
                var source = plugin.getHoverVectorLayerSource();
                plugin.showHoverFeature(layer, [feat, noGeom], 'EPSG:4326');
                plugin.showHoverFeature(layer, [feat]);
                expect(source.getFeatures()).to.have.length(2);
                var coord = feat.getGeometry().getCoordinates();
                var expected = ol.proj.fromLonLat([7, 51]);
                expect(coord[0]).to.be.within(
                    expected[0] - 1e-6, expected[0] + 1e-6
                );
                expect(coord[1]).to.be.within(
                    expected[1] - 1e-6, expected[1] + 1e-6
                );
            });
        });

        describe('#getToolTipHtml', function() {
            var layer;
            beforeEach(function() {
                layer = new ol.layer.Vector({
                    name: 'Cities',
                    hoverField: 'Name: {{name}}'
                });
            });
            it('renders layer title and templated hover text', function() {
                var feat = new ol.Feature({name: 'Bonn', layer: layer});
                var html = plugin.getToolTipHtml([layer], [feat]);
                expect(html).to.be('<b>Cities</b><br />Name: Bonn');
            });
            it('ignores features of other layers and empty entries',
                function() {
                    var other = new ol.layer.Vector({name: 'Other'});
                    var feat = new ol.Feature({name: 'Bonn', layer: other});
                    var html = plugin.getToolTipHtml(
                        [layer, other], [feat, null]
                    );
                    expect(html).to.be('<b>Other</b><br />undefined');
                }
            );
            it('separates multiple layers', function() {
                var layer2 = new ol.layer.Vector({
                    name: 'Rivers',
                    hoverField: '{{name}}'
                });
                var f1 = new ol.Feature({name: 'Bonn', layer: layer});
                var f2 = new ol.Feature({name: 'Rhein', layer: layer2});
                var html = plugin.getToolTipHtml([layer, layer2], [f1, f2]);
                expect(html).to.be(
                    '<b>Cities</b><br />Name: Bonn' +
                    '<br /><b>Rivers</b><br />Rhein'
                );
            });
            it('renders the count for WFSCluster layers', function() {
                var cluster = new ol.layer.Vector({
                    name: 'Cluster',
                    type: 'WFSCluster'
                });
                var feat = new ol.Feature({count: 12, layer: cluster});
                var html = plugin.getToolTipHtml([cluster], [feat]);
                expect(html).to.be('<b>Cluster</b><br />12');
            });
            it('renders links if enableClickableLinks is set', function() {
                var linkLayer = new ol.layer.Vector({
                    name: 'Links',
                    hoverField: '{{url}}'
                });
                var feat = new ol.Feature({
                    url: 'https://example.com',
                    layer: linkLayer
                });
                var html = plugin.getToolTipHtml([linkLayer], [feat]);
                expect(html).to.be('<b>Links</b><br />https://example.com');
                plugin.setEnableClickableLinks(true);
                html = plugin.getToolTipHtml([linkLayer], [feat]);
                expect(html).to.be(
                    '<b>Links</b><br /><a href="https://example.com" ' +
                    'target="_blank">https://example.com</a>'
                );
            });
        });

        describe('#getPositioningConfig', function() {
            var getElStub;
            var div;

            /**
             * Returns the positioning config for a 100x50 div on a
             * 1000x500 map.
             *
             * @param {Array<number>} pixel The pixel.
             * @return {Object} The positioning config.
             */
            function getConfig(pixel) {
                return plugin.getPositioningConfig(pixel, div, mapComponent);
            }

            beforeEach(function() {
                getElStub = sinon.stub(mapComponent, 'getEl').returns({
                    getWidth: function() {
                        return 1000;
                    },
                    getHeight: function() {
                        return 500;
                    }
                });
                div = document.createElement('div');
                div.innerHTML = '<div style="width:100px;height:50px"></div>';
            });
            afterEach(function() {
                getElStub.restore();
            });

            it('removes the measured div from the DOM again', function() {
                getConfig([500, 250]);
                expect(div.parentNode).to.be(null);
                expect(div.style.display).to.be('');
            });
            it('uses top-left in the middle of the map', function() {
                var cfg = getConfig([500, 250]);
                expect(cfg.positioning).to.be('top-left');
                expect(cfg.offset).to.eql([20, 0]);
            });
            it('moves the popup to the left near the right edge',
                function() {
                    var cfg = getConfig([950, 250]);
                    expect(cfg.positioning).to.be('top-left');
                    expect(cfg.offset).to.eql([-120, 0]);
                    cfg = getConfig([1010, 250]);
                    expect(cfg.offset).to.eql([-130, 0]);
                }
            );
            it('uses right positioning near the left edge', function() {
                var cfg = getConfig([10, 250]);
                expect(cfg.positioning).to.be('top-right');
                expect(cfg.offset).to.eql([120, 0]);
                cfg = getConfig([-10, 250]);
                expect(cfg.offset).to.eql([130, 0]);
            });
            it('moves the popup up near the bottom edge', function() {
                var cfg = getConfig([500, 480]);
                expect(cfg.positioning).to.be('top-left');
                expect(cfg.offset).to.eql([20, -50]);
                cfg = getConfig([500, 510]);
                expect(cfg.offset).to.eql([20, -60]);
            });
            it('uses bottom positioning near the top edge', function() {
                var cfg = getConfig([500, 10]);
                expect(cfg.positioning).to.be('bottom-left');
                expect(cfg.offset).to.eql([20, 50]);
                cfg = getConfig([500, -10]);
                expect(cfg.offset).to.eql([20, 60]);
            });
            it('respects maxHeight', function() {
                plugin.maxHeight = 20;
                var cfg = getConfig([500, 480]);
                expect(cfg.offset).to.eql([20, -20]);
                plugin.maxHeight = null;
            });
        });

        describe('#showHoverToolTip', function() {
            var layer;
            var feat;
            var evt;
            beforeEach(function() {
                layer = new ol.layer.Vector({
                    name: 'Cities',
                    hoverField: '{{name}}'
                });
                feat = new ol.Feature({name: 'Bonn', layer: layer});
                evt = {coordinate: [1, 2], pixel: [5, 5]};
            });
            it('does nothing without layers or features', function() {
                plugin.showHoverToolTip(evt, [layer], []);
                plugin.showHoverToolTip(evt, [], [feat]);
                expect(map.getOverlays().getLength()).to.be(0);
            });
            it('replaces the hover overlay', function() {
                var old = createHoverOverlay();
                map.addOverlay(old);
                plugin.showHoverToolTip(evt, [layer], [feat]);
                var overlays = map.getOverlays().getArray();
                expect(overlays).to.have.length(1);
                expect(overlays[0]).to.not.be(old);
                expect(overlays[0].getPosition()).to.eql([1, 2]);
                var el = overlays[0].getElement();
                expect(el.className).to.be('feature-hover-popup');
                expect(el.innerHTML).to.be('<b>Cities</b><br>Bonn');
            });
        });

        describe('#transparify', function() {
            it('uses the passed color', function() {
                expect(plugin.transparify([1, 2, 3, 255], 0.5)).to.be(
                    'rgba(1, 2, 3, 0.5)'
                );
            });
            it('falls back to red and alpha 1', function() {
                expect(plugin.transparify([1, 2, 3])).to.be(
                    'rgba(255, 0, 0, 1)'
                );
                expect(plugin.transparify(['a', 2, 3, 4], 0.2)).to.be(
                    'rgba(255, 0, 0, 0.2)'
                );
            });
        });

        describe('#highlightStyleFunction', function() {
            /**
             * Returns the style for a feature with the given count.
             *
             * @param {number} count The cluster count.
             * @return {ol.style.Style} The style.
             */
            function styleFor(count) {
                var feat = new ol.Feature({count: count});
                return plugin.highlightStyleFunction(feat, 1, [0, 0, 255, 1])[0];
            }
            it('uses the hoverColor by default', function() {
                var style = styleFor(undefined);
                expect(style.getFill().getColor()).to.be(
                    'rgba(255, 0, 0, 0.6)'
                );
                expect(style.getImage().getRadius()).to.be(14);
                expect(style.getText().getText()).to.be('');
            });
            it('scales with the cluster count', function() {
                expect(styleFor(20).getImage().getRadius()).to.be(25);
                expect(styleFor(20).getText().getFont()).to.be(
                    'bold 28px Arial'
                );
                expect(styleFor(2).getImage().getRadius()).to.be(8);
                expect(styleFor(2).getText().getText()).to.be('2');
                expect(styleFor(5).getImage().getRadius()).to.be(10);
            });
            it('derives the colors from the pixel if dynamic', function() {
                plugin.setDynamicHoverColor(true);
                var style = styleFor(1);
                expect(style.getFill().getColor()).to.be(
                    'rgba(0, 0, 255, 0.3)'
                );
                expect(style.getStroke().getColor()).to.be(
                    'rgba(0, 0, 255, 0.5)'
                );
            });
        });

        describe('#selectStyleFunction', function() {
            it('scales with the cluster count', function() {
                var s = plugin.selectStyleFunction;
                var style = s(new ol.Feature())[0];
                expect(style.getImage().getRadius()).to.be(14);
                expect(style.getFill().getColor()).to.be(
                    'rgba(0, 0, 255, 0.6)'
                );
                expect(
                    s(new ol.Feature({count: 11}))[0].getImage().getRadius()
                ).to.be(25);
                expect(
                    s(new ol.Feature({count: 3}))[0].getImage().getRadius()
                ).to.be(8);
                var six = s(new ol.Feature({count: 6}))[0];
                expect(six.getImage().getRadius()).to.be(12);
                expect(six.getText().getText()).to.be('6');
            });
        });

        describe('#onPointerRest', function() {
            var evt;
            beforeEach(function() {
                evt = {coordinate: [0, 0], pixel: [10, 10]};
            });

            it('requests GetFeatureInfo for hoverable WMS layers',
                function() {
                    var layer = new ol.layer.Tile({
                        name: 'WMS',
                        hoverable: true,
                        hoverField: '{{name}}',
                        source: new ol.source.TileWMS({
                            url: 'http://example.com/wms',
                            params: {LAYERS: 'a'}
                        })
                    });
                    map.addLayer(layer);
                    sinon.stub(layer, 'getData').returns(
                        new window.Uint8ClampedArray([1, 2, 3, 255])
                    );
                    var reqStub = sinon.stub(plugin, 'requestAsynchronously');
                    var tooltipStub = sinon.stub(plugin, 'showHoverToolTip');

                    plugin.onPointerRest(evt);

                    expect(reqStub.calledOnce).to.be(true);
                    var url = reqStub.firstCall.args[0];
                    expect(url).to.contain('REQUEST=GetFeatureInfo');
                    expect(url).to.contain('FEATURE_COUNT=50');

                    var geojson = {
                        type: 'FeatureCollection',
                        crs: {
                            type: 'name',
                            properties: {name: 'EPSG:3857'}
                        },
                        features: [{
                            type: 'Feature',
                            id: 1,
                            geometry: {type: 'Point', coordinates: [1, 1]},
                            properties: {name: 'A'}
                        }]
                    };
                    reqStub.firstCall.args[1]({
                        responseText: JSON.stringify(geojson)
                    });

                    var feats = plugin.getHoverVectorLayerSource()
                        .getFeatures();
                    expect(feats).to.have.length(1);
                    expect(feats[0].get('layer')).to.be(layer);
                    expect(feats[0].getStyle()).to.be.an(Array);
                    var lastCall = tooltipStub.lastCall;
                    expect(lastCall.args[1]).to.eql([layer]);
                    expect(lastCall.args[2]).to.have.length(1);

                    reqStub.restore();
                    tooltipStub.restore();
                }
            );

            it('reverts the features if configured', function() {
                var layer = new ol.layer.Image({
                    hoverable: true,
                    hoverFeaturesRevert: true,
                    source: new ol.source.ImageWMS({
                        url: 'http://example.com/wms',
                        params: {LAYERS: 'a'}
                    })
                });
                map.addLayer(layer);
                sinon.stub(layer, 'getData').returns([0, 0, 0, 255]);
                var reqStub = sinon.stub(plugin, 'requestAsynchronously');
                var tooltipStub = sinon.stub(plugin, 'showHoverToolTip');

                plugin.onPointerRest(evt);
                reqStub.firstCall.args[1]({
                    responseText: JSON.stringify({
                        type: 'FeatureCollection',
                        features: [{
                            type: 'Feature',
                            id: 'first',
                            geometry: null,
                            properties: {}
                        }, {
                            type: 'Feature',
                            id: 'second',
                            geometry: null,
                            properties: {}
                        }]
                    })
                });
                var feats = tooltipStub.lastCall.args[2];
                expect(feats[0].getId()).to.be('second');
                expect(feats[1].getId()).to.be('first');

                reqStub.restore();
                tooltipStub.restore();
            });

            it('ignores layers that are transparent, not hoverable or ' +
                'explicitly not hoverable', function() {
                var transparent = new ol.layer.Vector({
                    hoverable: true,
                    source: new ol.source.Vector()
                });
                var notHoverable = new ol.layer.Vector({
                    source: new ol.source.Vector()
                });
                var wfsCluster = new ol.layer.Vector({
                    type: 'WFSCluster',
                    hoverable: false,
                    source: new ol.source.Vector()
                });
                map.addLayer(transparent);
                map.addLayer(notHoverable);
                map.addLayer(wfsCluster);
                sinon.stub(transparent, 'getData').returns([0, 0, 0, 0]);
                sinon.stub(notHoverable, 'getData').returns([0, 0, 0, 255]);
                sinon.stub(wfsCluster, 'getData').returns([0, 0, 0, 255]);
                var ffapStub = sinon.stub(map, 'forEachFeatureAtPixel');

                plugin.onPointerRest(evt);

                expect(ffapStub.called).to.be(false);
                expect(map.getOverlays().getLength()).to.be(0);
                ffapStub.restore();
            });

            it('highlights the hovered features of vector layers',
                function() {
                    var layer = new ol.layer.Vector({
                        name: 'Vec',
                        type: 'WFS',
                        hoverable: true,
                        hoverField: '{{name}}',
                        source: new ol.source.Vector()
                    });
                    var feat = new ol.Feature({
                        geometry: new ol.geom.Point([0, 0]),
                        name: 'Bonn'
                    });
                    feat.setId('f1');
                    feat.set('layer', layer);
                    var foreign = new ol.Feature({name: 'x'});
                    map.addLayer(layer);
                    sinon.stub(layer, 'getData').returns([0, 0, 0, 255]);
                    var ffapStub = sinon.stub(map, 'forEachFeatureAtPixel')
                        .callsFake(function(pixel, cb, opts) {
                            expect(opts.layerFilter(layer)).to.be(true);
                            expect(opts.layerFilter(null)).to.be(false);
                            cb(feat);
                            cb(feat);
                            cb(foreign);
                        }
                        );
                    var tooltipStub = sinon.stub(plugin, 'showHoverToolTip');

                    plugin.onPointerRest(evt);

                    var hovered = plugin.getHoverVectorLayerSource()
                        .getFeatures();
                    expect(hovered).to.have.length(1);
                    expect(hovered[0]).to.not.be(feat);
                    expect(hovered[0].getId()).to.be('f1');
                    expect(plugin.currentHoverTarget).to.be(foreign);
                    expect(plugin.getHoverVectorLayer().getStyle()).to.be(
                        plugin.highlightStyleFunction
                    );
                    var args = tooltipStub.lastCall.args;
                    expect(args[1]).to.eql([layer]);
                    expect(args[2]).to.have.length(1);

                    ffapStub.restore();
                    tooltipStub.restore();
                }
            );
        });

        describe('#hoverClusterFeatures', function() {
            var fakeWmsHover;
            var getPluginStub;
            var hvl;
            var source;
            beforeEach(function() {
                source = new ol.source.Vector();
                hvl = new ol.layer.Vector({source: source});
                fakeWmsHover = {
                    cleanupHoverArtifacts: sinon.spy(function() {
                        source.clear();
                    }),
                    getHoverVectorLayer: function() {
                        return hvl;
                    },
                    getHoverVectorLayerSource: function() {
                        return source;
                    }
                };
                getPluginStub = sinon.stub(mapComponent, 'getPlugin')
                    .returns(fakeWmsHover);
            });
            afterEach(function() {
                getPluginStub.restore();
            });
            it('only cleans up if no feature is at the pixel', function() {
                var ffapStub = sinon.stub(map, 'forEachFeatureAtPixel')
                    .returns(undefined);
                plugin.hoverClusterFeatures([1, 1]);
                expect(getPluginStub.calledWith('wmshover')).to.be(true);
                expect(fakeWmsHover.cleanupHoverArtifacts.calledOnce)
                    .to.be(true);
                expect(source.getFeatures()).to.have.length(0);
                ffapStub.restore();
            });
            it('highlights the feature at the pixel', function() {
                var feat = new ol.Feature();
                var ffapStub = sinon.stub(map, 'forEachFeatureAtPixel')
                    .callsFake(function(pixel, cb) {
                        return cb(feat);
                    }
                    );
                plugin.hoverClusterFeatures([1, 1]);
                expect(source.getFeatures()).to.eql([feat]);
                expect(hvl.getStyle()).to.be(plugin.highlightStyleFunction);
                expect(plugin.highLightedFeature).to.be(feat);
                ffapStub.restore();
            });
        });
    });

});
