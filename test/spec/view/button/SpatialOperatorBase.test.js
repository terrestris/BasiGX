Ext.Loader.syncRequire(['BasiGX.view.button.SpatialOperatorBase']);

describe('BasiGX.view.button.SpatialOperatorBase', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.SpatialOperatorBase).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.button.SpatialOperatorBase');
            expect(inst).to.be.a(BasiGX.view.button.SpatialOperatorBase);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var btn;
        var selectionLayer;
        var targetLayer;
        var errorStub;
        var featA;
        var featB;
        var resultFeature;

        /**
         * Creates a square polygon feature.
         *
         * @param {Number} x The x coordinate of the lower left corner.
         * @param {Number} y The y coordinate of the lower left corner.
         * @param {Object} props Additional properties for the feature.
         * @return {ol.Feature} The created feature.
         */
        function square(x, y, props) {
            var feat = new ol.Feature(Ext.apply({
                geometry: new ol.geom.Polygon([[
                    [x, y], [x + 2, y], [x + 2, y + 2], [x, y + 2], [x, y]
                ]])
            }, props));
            return feat;
        }

        beforeEach(function() {
            errorStub = sinon.stub(BasiGX.util.MsgBox, 'error');
            selectionLayer = new ol.layer.Vector({
                source: new ol.source.Vector()
            });
            targetLayer = new ol.layer.Vector({
                source: new ol.source.Vector()
            });
            btn = Ext.create('BasiGX.view.button.SpatialOperatorBase', {
                selectionVectorLayer: selectionLayer,
                targetVectorLayer: targetLayer,
                featureArray: []
            });
            featA = square(0, 0, {id: 1, fid: 'f.1', name: 'A', kind: 'x'});
            featB = square(1, 1, {name: 'B'});
            resultFeature = square(5, 5);
            btn.processSelectedGeometries = sinon.stub().returns(
                resultFeature
            );
        });

        afterEach(function() {
            errorStub.restore();
            var win = Ext.ComponentQuery.query(
                'window[name=masterslavefeaturedialogwin]'
            );
            Ext.each(win, function(w) {
                w.destroy();
            });
            btn.destroy();
        });

        describe('#doProcess', function() {
            it('aborts without a selection layer', function() {
                btn.setSelectionVectorLayer(null);
                TestUtil.disableLogging();
                btn.doProcess();
                TestUtil.enableLogging();
                expect(btn.processSelectedGeometries.called).to.be(false);
                expect(errorStub.called).to.be(false);
            });

            it('is triggered by the click listener', function() {
                var spy = sinon.stub(btn, 'doProcess');
                btn.fireEvent('click', btn);
                expect(spy.calledOnce).to.be(true);
                spy.restore();
            });

            it('shows an error if not enough features are selected',
                function() {
                    selectionLayer.getSource().addFeature(featA);
                    btn.doProcess();
                    expect(errorStub.calledOnce).to.be(true);
                    expect(errorStub.firstCall.args[0]).to.be(
                        btn.getViewModel().get(
                            'noValidOrNotEnoughGeometriesSelectedText')
                    );
                    expect(btn.getFeatureArray()).to.eql([]);
                    expect(btn.processSelectedGeometries.called).to.be(false);
                }
            );

            it('shows an error if too many features are selected', function() {
                selectionLayer.getSource().addFeatures([
                    featA, featB, square(9, 9)
                ]);
                btn.doProcess();
                expect(errorStub.calledOnce).to.be(true);
                expect(errorStub.firstCall.args[0]).to.contain('2 objects');
                expect(btn.getFeatureArray()).to.eql([]);
                expect(btn.processSelectedGeometries.called).to.be(false);
            });

            it('processes the selected features and handles the result',
                function() {
                    targetLayer.getSource().addFeatures([featA, featB]);
                    selectionLayer.getSource().addFeatures([featA, featB]);
                    btn.doProcess();
                    expect(btn.processSelectedGeometries.calledOnce).to.be(
                        true);
                    var processed =
                        btn.processSelectedGeometries.firstCall.args[0];
                    expect(processed).to.have.length(2);
                    expect(processed).to.contain(featA);
                    expect(processed).to.contain(featB);
                    var feats = targetLayer.getSource().getFeatures();
                    // originals are removed, result is added
                    expect(feats).to.eql([resultFeature]);
                    // selection is cleaned up
                    expect(selectionLayer.getSource().getFeatures()).to.eql(
                        []);
                    expect(btn.getFeatureArray()).to.eql([]);
                }
            );

            it('opens the master/slave dialog if configured', function() {
                btn.setShowSelectMasterSlaveFeatureDialog(true);
                var dialogStub = sinon.stub(btn,
                    'createSelectMasterSlaveFeatureDialog');
                selectionLayer.getSource().addFeatures([featA, featB]);
                btn.doProcess();
                expect(dialogStub.calledOnce).to.be(true);
                expect(dialogStub.firstCall.args[0]).to.have.length(2);
                expect(btn.processSelectedGeometries.called).to.be(false);
                dialogStub.restore();
            });
        });

        describe('#handleOperationResult', function() {
            it('shows an error and cleans up for an invalid result',
                function() {
                    selectionLayer.getSource().addFeature(featA);
                    btn.setFeatureArray([featA, featB]);
                    btn.handleOperationResult(false);
                    expect(errorStub.calledOnce).to.be(true);
                    expect(errorStub.firstCall.args[0]).to.be(
                        btn.getViewModel().get('invalidResultGeometryText'));
                    expect(btn.getFeatureArray()).to.eql([]);
                    expect(selectionLayer.getSource().getFeatures()).to.eql(
                        []);
                    expect(targetLayer.getSource().getFeatures()).to.eql([]);
                }
            );

            it('copies the attributes of the first feature', function() {
                btn.setFeatureArray([featA, featB]);
                var f1 = square(10, 10);
                var f2 = square(20, 20);
                btn.handleOperationResult([f1, f2]);
                Ext.each([f1, f2], function(f) {
                    expect(f.get('name')).to.be('A');
                    expect(f.get('kind')).to.be('x');
                    expect(f.get('id')).to.be(undefined);
                    expect(f.get('fid')).to.be(undefined);
                    expect(f.getGeometry()).to.not.be(featA.getGeometry());
                });
                expect(targetLayer.getSource().getFeatures()).to.have.length(
                    2);
            });

            it('respects copyAttributesFromFirstSelectedFeature=false',
                function() {
                    btn.setCopyAttributesFromFirstSelectedFeature(false);
                    btn.setFeatureArray([featA, featB]);
                    btn.handleOperationResult(resultFeature);
                    expect(resultFeature.get('name')).to.be(undefined);
                }
            );

            it('keeps originals with removeSelectedGeometries...=false',
                function() {
                    btn.setRemoveSelectedGeometriesAfterOperation(false);
                    targetLayer.getSource().addFeatures([featA, featB]);
                    btn.setFeatureArray([featA, featB]);
                    btn.handleOperationResult(resultFeature);
                    expect(targetLayer.getSource().getFeatures()).to.have.
                        length(3);
                }
            );

            it('clears the highlight layer on cleanup', function() {
                btn.highLightLayer = new ol.layer.Vector({
                    source: new ol.source.Vector({features: [featA]})
                });
                btn.cleanup();
                expect(btn.highLightLayer.getSource().getFeatures()).to.eql(
                    []);
            });
        });

        describe('#addFeaturesToTargetVectorLayer', function() {
            it('does nothing without target layer', function() {
                btn.setTargetVectorLayer(null);
                expect(function() {
                    btn.addFeaturesToTargetVectorLayer([featA]);
                }).to.not.throwException();
            });
        });

        describe('#removeOriginalOperationFeatures', function() {
            it('does nothing without target layer', function() {
                btn.setTargetVectorLayer(null);
                btn.setFeatureArray([featA]);
                expect(function() {
                    btn.removeOriginalOperationFeatures();
                }).to.not.throwException();
            });

            it('keeps features flagged with keepFeature', function() {
                featB.keepFeature = true;
                targetLayer.getSource().addFeatures([featA, featB]);
                btn.setFeatureArray([featA, featB]);
                btn.removeOriginalOperationFeatures();
                expect(targetLayer.getSource().getFeatures()).to.eql([featB]);
            });

            it('warns if a feature is not part of the target layer',
                function() {
                    var warnStub = sinon.stub(Ext.log, 'warn');
                    targetLayer.getSource().addFeature(featA);
                    btn.setFeatureArray([featA, featB]);
                    btn.removeOriginalOperationFeatures();
                    expect(targetLayer.getSource().getFeatures()).to.eql([]);
                    expect(warnStub.calledOnce).to.be(true);
                    warnStub.restore();
                }
            );
        });

        describe('#highlightFeature', function() {
            var testObjs;
            var mapStub;

            beforeEach(function() {
                testObjs = TestUtil.setupTestObjects();
                mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent').
                    returns(testObjs.mapComponent);
            });

            afterEach(function() {
                mapStub.restore();
                if (btn.highLightLayer) {
                    testObjs.map.removeLayer(btn.highLightLayer);
                }
                TestUtil.teardownTestObjects(testObjs);
            });

            it('creates a highlight layer once and shows the feature',
                function() {
                    btn.highlightFeature(featA);
                    var layer = btn.highLightLayer;
                    expect(layer).to.be.an(ol.layer.Vector);
                    expect(testObjs.map.getLayers().getArray()).to.contain(
                        layer);
                    expect(layer.get(
                        BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER
                    )).to.be(false);
                    expect(layer.getSource().getFeatures()).to.eql([featA]);

                    btn.highlightFeature(featB);
                    expect(btn.highLightLayer).to.be(layer);
                    expect(layer.getSource().getFeatures()).to.eql([featB]);
                }
            );
        });

        describe('#createSelectMasterSlaveFeatureDialog', function() {
            var testObjs;
            var mapStub;

            beforeEach(function() {
                testObjs = TestUtil.setupTestObjects();
                mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent').
                    returns(testObjs.mapComponent);
            });

            afterEach(function() {
                mapStub.restore();
                if (btn.highLightLayer) {
                    testObjs.map.removeLayer(btn.highLightLayer);
                }
                TestUtil.teardownTestObjects(testObjs);
            });

            /**
             * Returns the currently open master/slave dialog.
             *
             * @return {Ext.window.Window} The dialog window.
             */
            function getWin() {
                return Ext.ComponentQuery.query(
                    'window[name=masterslavefeaturedialogwin]'
                )[0];
            }

            it('shows a dialog with one feature per grid', function() {
                btn.createSelectMasterSlaveFeatureDialog([featA, featB]);
                var win = getWin();
                expect(win).to.be.ok();
                expect(win.isVisible()).to.be(true);
                var grids = win.query('grid');
                expect(grids).to.have.length(2);
                expect(grids[0].getStore().getAt(0).data).to.be(featA);
                expect(grids[1].getStore().getAt(0).data).to.be(featB);
                expect(featA.displayName).to.be('Object 1');
                expect(featB.displayName).to.be('Object 2');
            });

            it('highlights features when hovering grid rows', function() {
                btn.createSelectMasterSlaveFeatureDialog([featA, featB]);
                var grids = getWin().query('grid');
                var view = grids[1].getView();
                view.fireEvent('itemmouseenter', view,
                    grids[1].getStore().getAt(0));
                expect(btn.highLightLayer.getSource().getFeatures()).to.eql(
                    [featB]);
                view = grids[0].getView();
                view.fireEvent('itemmouseenter', view,
                    grids[0].getStore().getAt(0));
                expect(btn.highLightLayer.getSource().getFeatures()).to.eql(
                    [featA]);
            });

            it('starts the operation with master and slave feature',
                function() {
                    targetLayer.getSource().addFeatures([featA, featB]);
                    btn.createSelectMasterSlaveFeatureDialog([featA, featB]);
                    var win = getWin();
                    var startBtn = win.down('button[text=Start operation]');
                    startBtn.handler(startBtn);
                    expect(getWin()).to.be(undefined);
                    var args = btn.processSelectedGeometries.firstCall.args[0];
                    expect(args).to.eql([featA, featB]);
                    expect(featB.keepFeature).to.be(true);
                    // the master was removed, the slave was kept
                    var feats = targetLayer.getSource().getFeatures();
                    expect(feats).to.have.length(2);
                    expect(feats).to.contain(featB);
                    expect(feats).to.contain(resultFeature);
                }
            );

            it('shows an error if a grid is empty', function() {
                btn.createSelectMasterSlaveFeatureDialog([featA, featB]);
                var win = getWin();
                win.query('grid')[1].getStore().removeAll();
                var startBtn = win.down('button[text=Start operation]');
                startBtn.handler(startBtn);
                expect(errorStub.calledOnce).to.be(true);
                expect(errorStub.firstCall.args[0]).to.be('Invalid selection');
                expect(btn.processSelectedGeometries.called).to.be(false);
                expect(getWin()).to.be(win);
            });

            it('clears highlight and feature array on close', function() {
                btn.setFeatureArray([featA, featB]);
                btn.createSelectMasterSlaveFeatureDialog([featA, featB]);
                btn.highlightFeature(featA);
                getWin().close();
                expect(btn.highLightLayer.getSource().getFeatures()).to.eql(
                    []);
                expect(btn.getFeatureArray()).to.eql([]);
            });
        });
    });
});
