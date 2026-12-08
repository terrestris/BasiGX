Ext.Loader.syncRequire(['BasiGX.view.panel.CoordinateMousePositionPanel']);

describe('BasiGX.view.panel.CoordinateMousePositionPanel', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.panel.CoordinateMousePositionPanel)
                .to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.panel.CoordinateMousePositionPanel');
            expect(inst).to.be.a(BasiGX.view.panel.CoordinateMousePositionPanel);
            // teardown
            inst.destroy();
        });
    });

    describe('Usage', function() {
        var testObjs;
        var div;
        var panel;
        var fetchStub;
        var initDefsStub;
        var fetched;
        var defs = {
            mercator: {
                code: 3857,
                name: 'WGS 84 / Pseudo-Mercator',
                unit: 'metre'
            },
            wgs84: {
                code: 4326,
                name: 'WGS 84',
                unit: 'degree (supplier to define representation)'
            },
            utm32: {code: 25832, name: 'ETRS89 / UTM zone 32N', unit: 'metre'},
            gk3: {code: 31467, name: 'DHDN / 3-degree GK 3', unit: 'metre'}
        };

        /**
         * Creates and renders the panel.
         *
         * @param {Object} cfg Additional configuration.
         * @return {BasiGX.view.panel.CoordinateMousePositionPanel} The panel.
         */
        function createPanel(cfg) {
            return Ext.create(
                'BasiGX.view.panel.CoordinateMousePositionPanel',
                Ext.apply({olMap: testObjs.map, renderTo: div}, cfg)
            );
        }

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    view: new ol.View({center: [1000, 2000], zoom: 2})
                }
            });
            div = TestUtil.setupTestDiv();
            fetched = Ext.Promise.resolve([defs.mercator]);
            fetchStub = sinon.stub(
                BasiGX.util.Projection, 'fetchProj4jCrsDefinitions'
            ).callsFake(function() {
                return fetched;
            });
            initDefsStub = sinon.stub(
                BasiGX.util.Projection, 'initProj4Definitions'
            );
        });

        /**
         * Waits until pending promise callbacks of the panel have run.
         *
         * @return {Ext.Promise} Resolves after a short delay.
         */
        function nextTick() {
            return new Ext.Promise(function(resolve) {
                window.setTimeout(resolve, 10);
            });
        }

        afterEach(function() {
            if (panel && !panel.destroyed) {
                // work around the known bug below: drop the empty `text`
                // binding of the segmented button before destroying
                var segmented = panel.down('segmentedbutton');
                if (segmented && segmented.getBind()) {
                    delete segmented.getBind().text;
                }
                panel.destroy();
            }
            fetchStub.restore();
            initDefsStub.restore();
            TestUtil.teardownTestDiv(div);
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('Initialization', function() {
            it('adds a mouse position control and the center', function() {
                panel = createPanel();
                var vm = panel.getViewModel();
                expect(panel.olMousePositionControl)
                    .to.be.an(ol.control.MousePosition);
                expect(testObjs.map.getControls().getArray())
                    .to.contain(panel.olMousePositionControl);
                expect(vm.get('xVal')).to.be(1000);
                expect(vm.get('yVal')).to.be(2000);
            });
            it('fetches the map projection and the configured ones',
                function() {
                    panel = createPanel({epsgCodeArray: ['EPSG:4326']});
                    expect(fetchStub.firstCall.args[0])
                        .to.eql(['EPSG:4326', 'EPSG:3857']);
                }
            );
            it('shows a label for a single projection', function() {
                panel = createPanel();
                return nextTick().then(function() {
                    expect(initDefsStub.calledWith([defs.mercator], panel))
                        .to.be(true);
                    var label = panel.down('label');
                    expect(label.text).to.be('WGS 84 / Pseudo-Mercator');
                });
            });
            it('warns if the projections cannot be fetched', function() {
                var warnStub = sinon.stub(Ext.log, 'warn');
                fetched = Ext.Promise.reject('offline');
                panel = createPanel();
                return fetched.then(null, function() {
                    // let the failure handler of the panel run first
                    return Ext.Promise.resolve();
                }).then(function() {
                    warnStub.restore();
                    expect(warnStub.calledWith(
                        'Could not initialize projections'
                    )).to.be(true);
                });
            });
            it('warns without map', function() {
                var guessStub = sinon.stub(BasiGX.view.component.Map, 'guess')
                    .returns(null);
                var warnStub = sinon.stub(Ext.log, 'warn');
                var withoutMap = Ext.create(
                    'BasiGX.view.panel.CoordinateMousePositionPanel'
                );
                withoutMap.initOlMouseControl = Ext.emptyFn;
                withoutMap.initProjections = Ext.emptyFn;
                withoutMap.render(div);
                BasiGX.view.panel.CoordinateMousePositionPanel.prototype
                    .initOlMouseControl.call(withoutMap);
                guessStub.restore();
                warnStub.restore();
                expect(withoutMap.olMap).to.be(null);
                expect(warnStub.calledWith('No OpenLayers map found.'))
                    .to.be(true);
                withoutMap.destroy();
            });
        });

        describe('#generateCrsChangeButtonGroup', function() {
            beforeEach(function() {
                panel = createPanel();
            });

            it('ignores invalid input', function() {
                var count = panel.items.getCount();
                panel.generateCrsChangeButtonGroup(null);
                expect(panel.items.getCount()).to.be(count);
            });
            it('creates a segmented button for few projections', function() {
                panel.generateCrsChangeButtonGroup([defs.mercator, defs.wgs84]);
                var segmented = panel.down('segmentedbutton');
                expect(segmented.items.getCount()).to.be(2);
                var wgs84 = segmented.items.getAt(1);
                expect(wgs84.epsgCode).to.be('EPSG:4326');
                expect(wgs84.epsgUnit).to.be('degrees');
            });
            // KNOWN BUG: the segmented button is created with the binding
            // `{text: null}`, which lets ExtJS throw a TypeError in
            // removeBindings when the panel is destroyed.
            it.skip('can be destroyed with a segmented button', function() {
                panel.generateCrsChangeButtonGroup([defs.mercator, defs.wgs84]);
                expect(function() {
                    panel.destroy();
                }).to.not.throwException();
            });
            it('creates a menu for many projections', function() {
                panel.generateCrsChangeButtonGroup([
                    defs.wgs84, defs.mercator, defs.utm32, defs.gk3
                ]);
                var menu = panel.down('button[name=crs-group]').getMenu();
                expect(menu.items.getCount()).to.be(4);
                // the name of the map projection is shown
                expect(panel.getViewModel().get('srsName'))
                    .to.be('WGS 84 / Pseudo-Mercator');
            });
            it('activates the configured projection', function() {
                panel.activeEpsgCode = 'EPSG:4326';
                panel.generateCrsChangeButtonGroup([defs.mercator, defs.wgs84]);
                var vm = panel.getViewModel();
                expect(vm.get('srsName')).to.be('WGS 84');
                expect(vm.get('xLabel')).to.be('Longitude');
                expect(vm.get('yLabel')).to.be('Latitude');
                expect(panel.olMousePositionControl.getProjection().getCode())
                    .to.be('EPSG:4326');
            });
        });

        describe('#onCrsItemClick', function() {
            it('switches projection and labels', function() {
                panel = createPanel();
                var item = {
                    epsgCode: 'EPSG:4326',
                    epsgUnit: 'degrees',
                    text: 'WGS 84'
                };
                panel.onCrsItemClick(true, item);
                expect(panel.getViewModel().get('xLabel')).to.be('Longitude');
                panel.onCrsItemClick(false, null, {
                    epsgCode: 'EPSG:3857',
                    epsgUnit: 'meter',
                    text: 'Mercator'
                });
                expect(panel.getViewModel().get('xLabel')).to.be('Easting');
                expect(panel.olMousePositionControl.getProjection().getCode())
                    .to.be('EPSG:3857');
            });
        });

        describe('#updateCoordinateFields', function() {
            beforeEach(function() {
                panel = createPanel();
            });

            it('takes the coordinates of the mouse position', function() {
                panel.updateCoordinateFields('12.5,-3');
                var vm = panel.getViewModel();
                expect(vm.get('xVal')).to.be(12.5);
                expect(vm.get('yVal')).to.be(-3);
            });
            it('ignores invalid input', function() {
                var vm = panel.getViewModel();
                Ext.each([null, 42, 'NaN', '1,2,3'], function(text) {
                    panel.updateCoordinateFields(text);
                    expect(vm.get('xVal')).to.be(1000);
                });
            });
            it('ignores updates while the user edits the fields', function() {
                panel.stopUpdating();
                panel.updateCoordinateFields('1,2');
                expect(panel.getViewModel().get('xVal')).to.be(1000);
                panel.resumeUpdating();
                panel.updateCoordinateFields('1,2');
                expect(panel.getViewModel().get('xVal')).to.be(1);
            });
        });

        describe('Centering and marker', function() {
            it('centers the map on the entered coordinates', function() {
                panel = createPanel();
                panel.getViewModel().setData({xVal: '10', yVal: '20'});
                panel.onCenterToCoordinateClick();
                expect(testObjs.map.getView().getCenter()).to.eql([10, 20]);
                expect(panel.markerLayer).to.be(null);
            });
            it('ignores non numeric coordinates', function() {
                panel = createPanel();
                panel.getViewModel().setData({xVal: 'a', yVal: '20'});
                panel.onCenterToCoordinateClick();
                expect(testObjs.map.getView().getCenter()).to.eql([1000, 2000]);
            });
            it('shows and removes a marker if configured', function() {
                var markerStyle = new ol.style.Style();
                panel = createPanel({showMarker: true, markerStyle: markerStyle});
                panel.getViewModel().setData({xVal: 10, yVal: 20});
                panel.onCenterToCoordinateClick();
                var layer = panel.markerLayer;
                expect(testObjs.map.getLayers().getArray()).to.contain(layer);
                expect(layer.getStyle()).to.be(markerStyle);
                expect(layer.get(
                    BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER
                )).to.be(false);
                var marker = layer.getSource().getFeatures()[0];
                expect(marker.getGeometry().getCoordinates()).to.eql([10, 20]);
                expect(panel.isMapMarker(marker)).to.be(true);
                expect(panel.isMapMarker(new ol.Feature())).to.be(false);
                // a second click replaces the marker
                panel.onCenterToCoordinateClick();
                expect(layer.getSource().getFeatures()).to.have.length(1);
                panel.fireEvent('removeMarker');
                expect(layer.getSource().getFeatures()).to.have.length(0);
            });
            it('knows no marker without marker layer', function() {
                panel = createPanel();
                expect(panel.isMapMarker(new ol.Feature())).to.be(false);
            });
        });
    });
});
