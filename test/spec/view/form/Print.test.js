Ext.Loader.syncRequire(['BasiGX.view.form.Print']);

describe('BasiGX.view.form.Print', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.form.Print).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.form.Print');
            expect(inst).to.be.a(BasiGX.view.form.Print);
            // teardown
            inst.destroy();
        });

        it('can be rendered', function() {
            var inst = Ext.create('BasiGX.view.form.Print', {
                renderTo: Ext.getBody()
            });
            expect(inst).to.be.a(BasiGX.view.form.Print);
            // teardown
            inst.destroy();
        });

        it('shows a hint if no url was configured', function() {
            var inst = Ext.create('BasiGX.view.form.Print');
            expect(inst.html).to.be('No Url provided!');
            expect(inst.down('combo[name=appCombo]')).to.be(null);
            inst.destroy();
        });
    });

    describe('With a print servlet', function() {
        var PRINT_URL = 'http://print.example.com/print/';
        var testObjs;
        var container;
        var form;
        var ajaxStub;
        var toastStub;
        var mapCmpStub;
        var printMapCmpStub;
        var capabilities;
        var appsResponse;

        /**
         * Returns a capabilities object as the Mapfish print servlet would
         * return it.
         *
         * @return {Object} The capabilities.
         */
        function getCapabilities() {
            return {
                app: 'default',
                formats: ['png', 'pdf'],
                layouts: [{
                    name: 'B-layout',
                    attributes: [{
                        name: 'map',
                        type: 'MapAttributeValues',
                        clientInfo: {
                            width: 400,
                            height: 200,
                            dpiSuggestions: [72, 150],
                            maxDPI: 400
                        }
                    }, {
                        'name': 'title',
                        'type': 'String',
                        'default': 'Default title'
                    }, {
                        name: 'comment',
                        type: 'String'
                    }, {
                        name: 'northArrowDef',
                        type: 'NorthArrowAttributeValues'
                    }, {
                        name: 'scalebar',
                        type: 'ScalebarAttributeValues'
                    }, {
                        name: 'legend',
                        type: 'LegendAttributeValue'
                    }, {
                        name: 'datasource',
                        type: 'DataSourceAttributeValue'
                    }, {
                        name: 'unsupported',
                        type: 'SomethingElse'
                    }]
                }, {
                    name: 'A-layout',
                    attributes: [{
                        name: 'map',
                        type: 'MapAttributeValues',
                        clientInfo: {
                            width: 200,
                            height: 400,
                            dpiSuggestions: [96],
                            maxDPI: 400
                        }
                    }]
                }]
            };
        }

        /**
         * Fake for `Ext.Ajax.request` which answers requests for the apps and
         * the capabilities of the print servlet.
         *
         * @param {Object} opts The request options.
         */
        function fakeRequest(opts) {
            var body;
            if (/apps\.json/.test(opts.url)) {
                body = appsResponse;
            } else if (/capabilities\.json/.test(opts.url)) {
                body = capabilities;
            }
            var response = {
                status: 200,
                responseText: Ext.encode(body)
            };
            Ext.callback(opts.callback, opts.scope, [opts, true, response]);
        }

        /**
         * Returns a promise that resolves after a short timeout.
         *
         * @return {Ext.Promise} The promise.
         */
        function wait() {
            return new Ext.Promise(function(resolve) {
                window.setTimeout(resolve, 20);
            });
        }

        /**
         * Creates the print form inside of a rendered container.
         *
         * @param {Object} cfg Additional config for the print form.
         * @return {BasiGX.view.form.Print} The print form.
         */
        function createForm(cfg) {
            form = Ext.create('BasiGX.view.form.Print', Ext.apply({
                url: PRINT_URL,
                useJsonp: false
            }, cfg));
            container = Ext.create('Ext.panel.Panel', {
                renderTo: Ext.getBody(),
                width: 400,
                height: 600,
                collapsible: true,
                layout: 'fit',
                items: [form]
            });
            return form;
        }

        /**
         * Selects the app `appName` in the apps combo, and resolves once the
         * capabilities are loaded.
         *
         * @param {String} appName The app to select.
         * @return {Ext.Promise} A promise resolving after the selection.
         */
        function selectApp(appName) {
            var combo = form.down('combo[name=appCombo]');
            combo.setValue(appName);
            // let the form validation settle, like with a real user
            return wait().then(function() {
                form.onAppSelected(combo);
                return wait();
            });
        }

        beforeEach(function() {
            capabilities = getCapabilities();
            appsResponse = ['zeta', 'default', 'alpha'];
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    view: new ol.View({center: [0, 0], zoom: 2})
                },
                mapComponentOpts: {width: 400, height: 300}
            });
            ajaxStub = sinon.stub(Ext.Ajax, 'request').callsFake(fakeRequest);
            toastStub = sinon.stub(Ext, 'toast');
            mapCmpStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            printMapCmpStub = sinon.stub(
                BasiGX.view.form.Print.prototype, 'getMapComponent'
            ).returns(testObjs.mapComponent);
        });

        afterEach(function() {
            if (container) {
                container.destroy();
                container = null;
            }
            if (form && !form.destroyed) {
                form.destroy();
            }
            form = null;
            ajaxStub.restore();
            toastStub.restore();
            mapCmpStub.restore();
            printMapCmpStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('apps store', function() {
            it('requests the apps from the servlet', function() {
                createForm();
                return wait().then(function() {
                    expect(ajaxStub.called).to.be(true);
                    var url = ajaxStub.firstCall.args[0].url;
                    expect(url.indexOf(PRINT_URL + 'apps.json')).to.be(0);
                });
            });

            it('uses a sorted list of apps in the combo', function() {
                createForm();
                return wait().then(function() {
                    var combo = form.down('combo[name=appCombo]');
                    expect(form.appsStore).to.be(combo.getStore());
                    expect(form.appsStore.getCount()).to.be(3);
                    var values = [];
                    form.appsStore.each(function(rec) {
                        values.push(rec.get(rec.getFields()[0].name));
                    });
                    expect(values).to.eql(['alpha', 'default', 'zeta']);
                });
            });

            it('uses a JSONP proxy by default', function() {
                var jsonpStub = sinon.stub(Ext.data.JsonP, 'request')
                    .returns({});
                form = Ext.create('BasiGX.view.form.Print', {
                    url: PRINT_URL
                });
                var proxy = form.remotePrintAppsStore.getProxy();
                expect(proxy).to.be.an(Ext.data.proxy.JsonP);
                expect(proxy.getCallbackKey()).to.be('jsonp');
                return wait().then(function() {
                    jsonpStub.restore();
                });
            });

            it('uses an ajax proxy if useJsonp is false', function() {
                createForm();
                var proxy = form.remotePrintAppsStore.getProxy();
                expect(proxy).to.be.an(Ext.data.proxy.Ajax);
                expect(proxy.getReader()).to.be.an(Ext.data.reader.Json);
            });
        });

        describe('map related setup', function() {
            it('adds a print extent layer to the map', function() {
                createForm();
                var key = BasiGX.view.form.Print.LAYER_IDENTIFIER_KEY;
                var layer = form.extentLayer;
                expect(layer).to.be.an(ol.layer.Vector);
                expect(layer.get(key)).to.be(true);
                expect(layer.get(
                    BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER
                )).to.be(false);
                expect(testObjs.map.getLayers().getArray()).to.contain(layer);
            });

            it('replaces an existing print extent layer', function() {
                createForm();
                var oldLayer = form.extentLayer;
                form.addExtentLayer();
                var layers = testObjs.map.getLayers().getArray();
                expect(layers).to.not.contain(oldLayer);
                expect(layers).to.contain(form.extentLayer);
                expect(form.extentLayer).to.not.be(oldLayer);
            });

            it('adds no transform interaction by default', function() {
                createForm();
                expect(form.transformInteraction).to.be(null);
            });

            it('adds no layer etc. in skipMapMode', function() {
                createForm({skipMapMode: true});
                expect(form.extentLayer).to.be(null);
                var fc = form.down('fieldcontainer[name=defaultFieldContainer]');
                expect(fc.hidden).to.be(true);
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('adds a transform interaction if movable', function() {
                createForm({
                    printExtentMovable: true,
                    printExtentRotatable: true
                });
                var interaction = form.transformInteraction;
                expect(interaction).to.be.an(ol.interaction.Transform);
                expect(interaction.getActive()).to.be(true);
                expect(interaction.getMap()).to.be(testObjs.map);
                expect(interaction.get('translate')).to.be(true);
                expect(interaction.get('scale')).to.be(false);
                expect(interaction.get('stretch')).to.be(false);
                expect(interaction.get('rotate')).to.be(true);
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('can keep the aspect ratio always', function() {
                createForm({
                    printExtentScalable: true,
                    alwaysKeepAspectRatio: true
                });
                var interaction = form.transformInteraction;
                expect(interaction.get('scale')).to.be(true);
                expect(interaction.get('keepAspectRatio')).to.be(
                    ol.events.condition.always
                );
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('keeps aspect ratio only with shift by default', function() {
                createForm({printExtentScalable: true});
                var interaction = form.transformInteraction;
                expect(interaction.get('keepAspectRatio')).to.be(
                    ol.events.condition.shiftKeyOnly
                );
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('replaces an existing transform interaction', function() {
                createForm({printExtentMovable: true});
                var old = form.transformInteraction;
                form.addExtentInteractions();
                expect(form.transformInteraction).to.not.be(old);
                var interactions = testObjs.map.getInteractions().getArray();
                expect(interactions).to.not.contain(old);
                expect(interactions).to.contain(form.transformInteraction);
            });

            it('reacts on parent collapse / expand', function() {
                createForm();
                var cleanupSpy = sinon.spy(form, 'cleanupPrintExtent');
                var renderSpy = sinon.spy(form, 'renderAllClientInfos');
                container.fireEvent('collapse', container);
                container.fireEvent('expand', container);
                expect(cleanupSpy.callCount).to.be(1);
                expect(renderSpy.callCount).to.be(1);
                cleanupSpy.restore();
                renderSpy.restore();
            });
        });

        describe('capabilities', function() {
            it('requests capabilities of the selected app', function() {
                createForm();
                return selectApp('default').then(function() {
                    var urls = Ext.Array.map(ajaxStub.args, function(a) {
                        return a[0].url;
                    });
                    var expected = PRINT_URL + 'default/capabilities.json';
                    var found = Ext.Array.some(urls, function(url) {
                        return url.indexOf(expected) === 0;
                    });
                    expect(found).to.be(true);
                    expect(form.provider).to.be.a(
                        GeoExt.data.MapfishPrintProvider
                    );
                });
            });

            it('adds generic fieldset and enables printing', function() {
                createForm();
                var addedSpy = sinon.spy();
                form.on('genericfieldsetadded', addedSpy);
                return selectApp('default').then(function() {
                    expect(form.down('[name="generic-fieldset"]')).to.be.ok();
                    var btn = form.down('button[name="createPrint"]');
                    expect(btn.isDisabled()).to.be(false);
                    expect(addedSpy.callCount).to.be(1);
                });
            });

            it('offers sorted layouts and formats', function() {
                createForm();
                return selectApp('default').then(function() {
                    var layoutCombo = form.down('combo[name="layout"]');
                    var formatCombo = form.down('combo[name="format"]');
                    var layoutStore = layoutCombo.getStore();
                    expect(layoutStore.getAt(0).get('name')).to.be('A-layout');
                    expect(layoutStore.getAt(1).get('name')).to.be('B-layout');
                    // the first layout is selected
                    expect(layoutCombo.getValue()).to.be('A-layout');
                    expect(formatCombo.getStore().getCount()).to.be(2);
                    expect(formatCombo.getValue()).to.be('pdf');
                    expect(form.getLayoutRec().get('name')).to.be('A-layout');
                });
            });

            it('reuses the generic fieldset if it exists', function() {
                createForm();
                return selectApp('default').then(function() {
                    form.addGenericFieldset(form.provider);
                    var fieldsets = form.query('[name="generic-fieldset"]');
                    expect(fieldsets.length).to.be(1);
                    expect(form.query('combo[name="layout"]').length).to.be(1);
                    expect(form.query('combo[name="format"]').length).to.be(1);
                });
            });

            it('can remove the generic fieldset', function() {
                createForm();
                // does not fail when there is none
                form.removeGenericFieldset();
                return selectApp('default').then(function() {
                    var fs = form.down('[name="generic-fieldset"]');
                    var removeSpy = sinon.spy(form, 'remove');
                    form.removeGenericFieldset();
                    expect(removeSpy.calledWith(fs)).to.be(true);
                    removeSpy.restore();
                });
            });

            it('disables printing on capability errors', function() {
                capabilities = [];
                createForm();
                return selectApp('default').then(function() {
                    var btn = form.down('button[name="createPrint"]');
                    expect(btn.isDisabled()).to.be(true);
                    expect(toastStub.callCount).to.be(1);
                    expect(toastStub.firstCall.args[0]).to.be(
                        'Template is broken and can not be used.'
                    );
                });
            });
        });

        describe('layout attributes', function() {
            /**
             * Selects the layout with the passed name.
             *
             * @param {String} name The name of the layout.
             */
            function selectLayout(name) {
                form.down('combo[name="layout"]').setValue(name);
            }

            it('adds a fieldset for the map attribute', function() {
                createForm();
                return selectApp('default').then(function() {
                    var mapFs = form.down(
                        'fieldset[name=attributes] fieldset[name=map]'
                    );
                    expect(mapFs).to.be.ok();
                    expect(mapFs.title).to.be('map (200 × 400)');
                    var dpiCombo = mapFs.down('combo[name=dpi]');
                    expect(dpiCombo.getValue()).to.be(96);
                });
            });

            it('adds fields for all supported attributes', function() {
                createForm();
                return selectApp('default').then(function() {
                    selectLayout('B-layout');
                    var attrFs = form.down('fieldset[name=attributes]');
                    var title = attrFs.down('textfield[name=title]');
                    expect(title.getValue()).to.be('Default title');
                    expect(attrFs.down('textfield[name=comment]')).to.be.ok();
                    expect(attrFs.down('textfield[name=datasource]'))
                        .to.be.ok();
                    Ext.each(['northArrowDef', 'scalebar', 'legend'],
                        function(name) {
                            var cb = attrFs.down('checkbox[name=' + name + ']');
                            expect(cb).to.be.ok();
                            expect(cb.getValue()).to.be(true);
                        }
                    );
                    expect(attrFs.down('[name=unsupported]')).to.be(null);
                    // datasources are not yet supported
                    expect(toastStub.calledWith(
                        'Data Source not yet supported'
                    )).to.be(true);
                    // only one attributes fieldset
                    expect(form.query('fieldset[name=attributes]').length)
                        .to.be(1);
                });
            });

            it('fires events when attributes are added', function() {
                createForm();
                var addSpy = sinon.spy();
                form.on('attributefieldsadd', addSpy);
                form.on('beforeattributefieldsadd', function(f, fields) {
                    if (fields.name === 'comment') {
                        return false;
                    }
                    if (fields.name === 'title') {
                        fields.value = 'Changed';
                    }
                });
                return selectApp('default').then(function() {
                    selectLayout('B-layout');
                    var attrFs = form.down('fieldset[name=attributes]');
                    expect(attrFs.down('textfield[name=comment]')).to.be(null);
                    var title = attrFs.down('textfield[name=title]');
                    expect(title.getValue()).to.be('Changed');
                    var added = Ext.Array.map(addSpy.args, function(args) {
                        return args[2];
                    });
                    expect(added).to.contain(title);
                });
            });

            it('resets rotation and extent on layout change', function() {
                createForm();
                return selectApp('default').then(function() {
                    form.currentRotationInDegrees = 42;
                    form.currentExtent = new ol.Feature();
                    selectLayout('B-layout');
                    expect(form.currentRotationInDegrees).to.be(0);
                    expect(form.currentExtent).to.be(null);
                });
            });
        });

        describe('print extent', function() {
            it('renders the print extent into the layer', function() {
                createForm();
                return selectApp('default').then(function() {
                    var feats = form.extentLayer.getSource().getFeatures();
                    expect(feats.length).to.be(1);
                    var mapFs = form.down('fieldset[name=map]');
                    expect(mapFs.extentFeature).to.be(feats[0]);
                    // portrait clientInfo: higher than wide
                    var extent = feats[0].getGeometry().getExtent();
                    var w = ol.extent.getWidth(extent);
                    var h = ol.extent.getHeight(extent);
                    expect(h / w).to.be.within(1.99, 2.01);
                });
            });

            it('rerenders the extent when the map moved', function() {
                createForm();
                return selectApp('default').then(function() {
                    var feat = form.extentLayer.getSource().getFeatures()[0];
                    testObjs.map.dispatchEvent('moveend');
                    var feats = form.extentLayer.getSource().getFeatures();
                    expect(feats.length).to.be(1);
                    expect(feats[0]).to.not.be(feat);
                });
            });

            it('uses a manually changed extent', function() {
                createForm();
                return selectApp('default').then(function() {
                    var geom = ol.geom.Polygon.fromExtent([0, 0, 10, 10]);
                    form.currentExtent = new ol.Feature(geom);
                    form.renderAllClientInfos();
                    var feat = form.extentLayer.getSource().getFeatures()[0];
                    expect(feat.getGeometry().getExtent()).to.eql(
                        [0, 0, 10, 10]
                    );
                });
            });

            it('cleans up the extent without interaction', function() {
                createForm();
                return selectApp('default').then(function() {
                    var unSpy = sinon.spy(testObjs.map, 'un');
                    form.cleanupPrintExtent();
                    expect(form.transformInteraction).to.be(null);
                    expect(form.extentLayer.getSource().getFeatures().length)
                        .to.be(0);
                    expect(unSpy.calledWith(
                        'moveend', form.renderAllClientInfos
                    )).to.be(true);
                    unSpy.restore();
                    // extent is not rendered on moveend anymore
                    testObjs.map.dispatchEvent('moveend');
                    expect(form.extentLayer.getSource().getFeatures().length)
                        .to.be(0);
                });
            });

            it('cleans up the extent on collapse', function() {
                createForm();
                return selectApp('default').then(function() {
                    container.collapse();
                    expect(form.extentLayer.getSource().getFeatures().length)
                        .to.be(0);
                });
            });

            it('does not render while collapsed', function() {
                createForm();
                return selectApp('default').then(function() {
                    form.extentLayer.getSource().clear();
                    sinon.stub(form, 'getCollapsed').returns(true);
                    form.renderAllClientInfos();
                    expect(form.extentLayer.getSource().getFeatures().length)
                        .to.be(0);
                    form.getCollapsed.restore();
                });
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('updates the extent after transformation', function() {
                createForm({
                    printExtentMovable: true,
                    printExtentRotatable: true
                });
                return selectApp('default').then(function() {
                    var interaction = form.transformInteraction;
                    var selectSpy = sinon.spy(interaction, 'select');
                    var geom = ol.geom.Polygon.fromExtent([0, 0, 10, 10]);
                    var moved = new ol.Feature(geom);
                    interaction.dispatchEvent({
                        type: 'translateend',
                        feature: moved
                    });
                    expect(form.currentExtent).to.be(moved);
                    var feat = form.extentLayer.getSource().getFeatures()[0];
                    expect(feat.getGeometry().getExtent()).to.eql(
                        [0, 0, 10, 10]
                    );
                    expect(selectSpy.calledWith(feat)).to.be(true);

                    interaction.dispatchEvent({
                        type: 'rotateend',
                        feature: moved,
                        angle: Math.PI / 2
                    });
                    expect(form.currentRotationInDegrees).to.be(90);
                    selectSpy.restore();
                });
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('resets the transform interaction on rerender', function() {
                createForm({printExtentMovable: true});
                var setActiveSpy = sinon.spy(
                    form.transformInteraction, 'setActive'
                );
                form.resetExtentInteraction();
                expect(setActiveSpy.args).to.eql([[false], [true]]);
                expect(form.transformInteraction.getActive()).to.be(true);
                setActiveSpy.restore();
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('cleans up extent and interaction', function() {
                createForm({printExtentMovable: true});
                return selectApp('default').then(function() {
                    var interaction = form.transformInteraction;
                    var unSpy = sinon.spy(testObjs.map, 'un');
                    form.cleanupPrintExtent();
                    expect(form.transformInteraction).to.be(null);
                    expect(interaction.getActive()).to.be(false);
                    expect(testObjs.map.getInteractions().getArray())
                        .to.not.contain(interaction);
                    expect(form.extentLayer.getSource().getFeatures().length)
                        .to.be(0);
                    expect(unSpy.calledWith(
                        'moveend', form.renderAllClientInfos
                    )).to.be(true);
                    unSpy.restore();
                });
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('cleans up an interaction not on a map', function() {
                createForm({printExtentMovable: true});
                var interaction = form.transformInteraction;
                testObjs.map.removeInteraction(interaction);
                form.cleanupTransformInteraction();
                expect(form.transformInteraction).to.be(null);
                expect(interaction.getActive()).to.be(false);
            });
        });

        describe('layer filters', function() {
            /**
             * Creates a layer for the filter tests.
             *
             * @param {Object} props The properties of the layer.
             * @param {Boolean} checked Whether the layer is checked.
             * @param {ol.source.Source} source An optional source.
             * @return {ol.layer.Layer} The layer.
             */
            function makeLayer(props, checked, source) {
                var layer = new ol.layer.Tile(Ext.apply({
                    source: source || new ol.source.OSM()
                }, props));
                layer.checked = checked;
                return layer;
            }

            it('layerFilter checks checked, name, opacity, tree', function() {
                var filter = BasiGX.view.form.Print.prototype.layerFilter;
                var key = BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER;
                var props = {name: 'a', opacity: 1};
                expect(filter(makeLayer(props, true))).to.be(true);
                expect(filter(makeLayer(props, false))).to.be(false);
                expect(filter(makeLayer({opacity: 1}, true))).to.be(false);
                expect(filter(makeLayer({name: 'a', opacity: 0}, true)))
                    .to.be(false);
                var hidden = makeLayer(props, true);
                hidden.set(key, false);
                expect(filter(hidden)).to.be(false);
            });

            it('layerFilter skips empty vector layers', function() {
                var filter = BasiGX.view.form.Print.prototype.layerFilter;
                var source = new ol.source.Vector();
                var layer = new ol.layer.Vector({
                    name: 'v',
                    source: source
                });
                layer.checked = true;
                expect(filter(layer)).to.be(false);
                source.addFeature(new ol.Feature(new ol.geom.Point([0, 0])));
                expect(filter(layer)).to.be(true);
            });

            it('legendLayerFilter skips background layers', function() {
                var filter = BasiGX.view.form.Print.prototype
                    .legendLayerFilter;
                expect(filter(makeLayer({name: 'a', opacity: 1}, true)))
                    .to.be(true);
                expect(filter(makeLayer(
                    {name: 'Hintergrundkarte', opacity: 1}, true
                ))).to.be(false);
                expect(filter(makeLayer({name: 'a', opacity: 0}, true)))
                    .to.be(false);
                expect(filter(makeLayer({name: 'a', opacity: 1}, false)))
                    .to.be(false);
            });
        });

        describe('printing', function() {
            var submitStub;
            var windowOpenStub;

            /**
             * Adds layers to the test map that are used for the print.
             */
            function addLayers() {
                var tileWms = new ol.layer.Tile({
                    name: 'TileWMS',
                    source: new ol.source.TileWMS({
                        url: 'http://wms.example.com/tile',
                        params: {LAYERS: 'tiles'}
                    })
                });
                var imageWms = new ol.layer.Image({
                    name: 'ImageWMS',
                    source: new ol.source.ImageWMS({
                        url: 'http://wms.example.com/image',
                        params: {LAYERS: 'images'}
                    })
                });
                var withLegend = new ol.layer.Tile({
                    name: 'WithLegend',
                    legendUrl: 'http://legend.example.com/l.png',
                    source: new ol.source.TileWMS({
                        url: 'http://wms.example.com/tile2',
                        params: {LAYERS: 'tiles2'}
                    })
                });
                var osm = new ol.layer.Tile({
                    name: 'OSM',
                    source: new ol.source.OSM()
                });
                var unchecked = new ol.layer.Tile({
                    name: 'Unchecked',
                    source: new ol.source.TileWMS({
                        url: 'http://wms.example.com/unchecked',
                        params: {LAYERS: 'unchecked'}
                    })
                });
                Ext.each([tileWms, imageWms, withLegend, osm], function(l) {
                    l.checked = true;
                });
                Ext.each([tileWms, imageWms, withLegend, osm, unchecked],
                    function(l) {
                        testObjs.map.addLayer(l);
                    }
                );
            }

            /**
             * Returns the spec that was submitted.
             *
             * @return {Object} The decoded spec.
             */
            function getSubmittedSpec() {
                var submitForm = submitStub.firstCall.thisValue;
                var field = submitForm.down('textfield[name=spec]');
                return Ext.decode(field.getValue());
            }

            beforeEach(function() {
                submitStub = sinon.stub(Ext.form.Panel.prototype, 'submit');
                windowOpenStub = sinon.stub(window, 'open');
            });

            afterEach(function() {
                Ext.each(submitStub.thisValues, function(submitForm) {
                    submitForm.destroy();
                });
                submitStub.restore();
                windowOpenStub.restore();
            });

            it('builds the legend object', function() {
                addLayers();
                createForm();
                var legend = form.getLegendObject();
                expect(legend.name).to.be('');
                var names = Ext.Array.pluck(legend.classes, 'name');
                expect(names).to.eql(['TileWMS', 'ImageWMS', 'WithLegend']);
                var tileIcon = legend.classes[0].icons[0];
                expect(tileIcon.indexOf('http://wms.example.com/tile?'))
                    .to.be(0);
                expect(tileIcon).to.contain('REQUEST=GetLegendGraphic');
                expect(tileIcon).to.contain('LAYER=tiles');
                var imageIcon = legend.classes[1].icons[0];
                expect(imageIcon.indexOf('http://wms.example.com/image?'))
                    .to.be(0);
                expect(imageIcon).to.contain('LAYER=images');
                expect(legend.classes[2].icons).to.eql(
                    ['http://legend.example.com/l.png']
                );
            });

            it('returns north arrow and scalebar objects', function() {
                createForm();
                expect(form.getNorthArrowObject()).to.eql({
                    graphic: 'file://NorthArrow_10.svg',
                    backgroundColor: 'rgba(0, 0, 0, 0)'
                });
                var scalebar = form.getScaleBarObject();
                expect(scalebar.intervals).to.be(2);
                expect(scalebar.renderAsSvg).to.be(true);
            });

            it('submits the print spec to the servlet', function() {
                addLayers();
                createForm();
                return selectApp('default').then(function() {
                    form.down('combo[name="layout"]').setValue('B-layout');
                    form.down('textfield[name=title]').setValue('My map');
                    form.down('combo[name=dpi]').setValue(150);
                    var btn = form.down('button[name="createPrint"]');
                    btn.handler.call(btn);

                    expect(submitStub.callCount).to.be(1);
                    var submitForm = submitStub.firstCall.thisValue;
                    expect(submitForm.url).to.be(
                        PRINT_URL + 'default/buildreport.pdf'
                    );
                    expect(submitForm.standardSubmit).to.be(true);

                    var spec = getSubmittedSpec();
                    expect(spec.layout).to.be('B-layout');
                    var attrs = spec.attributes;
                    expect(attrs.title).to.be('My map');
                    expect(attrs.northArrowDef.graphic).to.be(
                        'file://NorthArrow_10.svg'
                    );
                    expect(attrs.scalebar.color).to.be('black');
                    expect(attrs.legend.classes.length).to.be(3);
                    expect(attrs.map.dpi).to.be(150);
                    expect(attrs.map.rotation).to.be(0);
                    expect(attrs.map.projection).to.be('EPSG:3857');
                    var feat = form.extentLayer.getSource().getFeatures()[0];
                    expect(attrs.map.bbox).to.eql(
                        feat.getGeometry().getExtent()
                    );
                    // the unchecked layer is filtered, order is reversed
                    var layers = attrs.map.layers;
                    expect(layers.length).to.be(4);
                    expect(Ext.encode(layers)).to.not.contain('unchecked');
                    expect(layers[3].layers).to.eql(['tiles']);
                    expect(layers[2].layers).to.eql(['images']);
                });
            });

            // KNOWN BUG: ol.interaction.Transform cannot be constructed (fixed in 850ef774)
            it.skip('unrotates the extent of a rotated print', function() {
                createForm({
                    printExtentMovable: true,
                    printExtentRotatable: true
                });
                return selectApp('default').then(function() {
                    var geom = ol.geom.Polygon.fromExtent([-10, -5, 10, 5]);
                    form.currentExtent = new ol.Feature(geom);
                    form.renderAllClientInfos();
                    form.currentRotationInDegrees = 90;
                    form.transformInteraction.center_ = [0, 0];
                    form.createPrint();

                    var attrs = getSubmittedSpec().attributes;
                    expect(attrs.map.rotation).to.be(90);
                    var bbox = attrs.map.bbox;
                    expect(bbox[0]).to.be.within(-5.0001, -4.9999);
                    expect(bbox[1]).to.be.within(-10.0001, -9.9999);
                    expect(bbox[2]).to.be.within(4.9999, 5.0001);
                    expect(bbox[3]).to.be.within(9.9999, 10.0001);
                });
            });

            it('download button opens the configured link', function() {
                createForm();
                var btn = form.down('button[name=downloadPrint]');
                btn.link = 'http://print.example.com/report.pdf';
                btn.handler.call(btn, btn);
                expect(windowOpenStub.calledWith(btn.link)).to.be(true);
            });

            it('download button raises without a link', function() {
                createForm();
                var btn = form.down('button[name=downloadPrint]');
                expect(function() {
                    btn.handler.call(btn, btn);
                }).to.throwException(/No downloadlink defined/);
                expect(windowOpenStub.called).to.be(false);
            });
        });

        describe('#getMapComponent', function() {
            it('returns the first map component', function() {
                printMapCmpStub.restore();
                var got = BasiGX.view.form.Print.prototype.getMapComponent();
                expect(got).to.be(
                    Ext.ComponentQuery.query('gx_component_map')[0]
                );
                printMapCmpStub = sinon.stub(
                    BasiGX.view.form.Print.prototype, 'getMapComponent'
                ).returns(testObjs.mapComponent);
            });
        });
    });
});
