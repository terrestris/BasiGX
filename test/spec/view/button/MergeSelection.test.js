Ext.Loader.syncRequire([
    'BasiGX.view.button.MergeSelection',
    'BasiGX.view.grid.FeatureGrid'
]);

describe('BasiGX.view.button.MergeSelection', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.MergeSelection).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.button.MergeSelection');
            expect(inst).to.be.a(BasiGX.view.button.MergeSelection);
            // teardown
            inst.destroy();
        });
    });

    describe('Handler', function() {
        var createStub;
        var fakeWin;
        var sourceLayer;
        var targetLayer;
        var extraLayers;

        beforeEach(function() {
            fakeWin = {};
            createStub = sinon.stub(Ext, 'create');
            createStub.callThrough();
            createStub.withArgs(sinon.match({xtype: 'basigx-window-merge'}))
                .returns(fakeWin);
            sourceLayer = new ol.layer.Vector({source: new ol.source.Vector()});
            targetLayer = new ol.layer.Vector({source: new ol.source.Vector()});
            extraLayers = [
                new ol.layer.Vector({source: new ol.source.Vector()})
            ];
        });

        afterEach(function() {
            createStub.restore();
        });

        /**
         * Returns the config passed to create the merge window.
         *
         * @return {Object} The merge window config.
         */
        function getMergeWinCfg() {
            var call = createStub.withArgs(
                sinon.match({xtype: 'basigx-window-merge'})).firstCall;
            return call && call.args[0];
        }

        it('opens a merge window using a custom grid selector', function() {
            var mergedSpy = sinon.spy();
            var btn = Ext.create('BasiGX.view.button.MergeSelection', {
                sourceLayer: sourceLayer,
                extraTargetLayers: extraLayers,
                mergedFeaturesFn: mergedSpy,
                featureGridSelectorFn: function() {
                    return {
                        getLayer: function() {
                            return targetLayer;
                        }
                    };
                }
            });
            btn.handler();
            var cfg = getMergeWinCfg();
            expect(cfg.sourceLayer).to.be(sourceLayer);
            expect(cfg.targetLayer).to.be(targetLayer);
            expect(cfg.extraTargetLayers).to.be(extraLayers);

            var feats = [new ol.Feature()];
            cfg.mergedFeaturesFn(feats);
            expect(mergedSpy.calledOnce).to.be(true);
            expect(mergedSpy.firstCall.args[0]).to.be(feats);
            btn.destroy();
        });

        it('does not fail without mergedFeaturesFn', function() {
            var btn = Ext.create('BasiGX.view.button.MergeSelection', {
                featureGridSelectorFn: function() {
                    return {
                        getLayer: function() {
                            return targetLayer;
                        }
                    };
                }
            });
            btn.handler();
            expect(function() {
                getMergeWinCfg().mergedFeaturesFn([]);
            }).to.not.throwException();
            btn.destroy();
        });

        it('uses the feature grid of its parent window', function() {
            var testObjs = TestUtil.setupTestObjects();
            var win = Ext.create('Ext.window.Window', {
                items: [{
                    xtype: 'basigx-grid-featuregrid',
                    layer: targetLayer,
                    map: testObjs.mapComponent
                }, {
                    xtype: 'basigx-button-mergeselection',
                    sourceLayer: sourceLayer
                }]
            });
            var btn = win.down('basigx-button-mergeselection');
            btn.handler();
            var cfg = getMergeWinCfg();
            expect(cfg.targetLayer).to.be(targetLayer);
            expect(cfg.sourceLayer).to.be(sourceLayer);
            win.destroy();
            TestUtil.teardownTestObjects(testObjs);
        });
    });
});
