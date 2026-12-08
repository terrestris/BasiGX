Ext.Loader.syncRequire(['BasiGX.view.button.SpatialOperatorDifference']);
describe('BasiGX.view.button.SpatialOperatorDifference', function() {
    // methods that invoke `Ext.window.MessageBox` would fail the tests
    var errorStub;
    beforeEach(function() {
        errorStub = sinon.stub(BasiGX.util.MsgBox, 'error');
    });
    afterEach(function() {
        errorStub.restore();
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.SpatialOperatorDifference).
                to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var btn = Ext.create(
                'BasiGX.view.button.SpatialOperatorDifference');
            expect(btn).to.be.a(BasiGX.view.button.SpatialOperatorDifference);
            // teardown
            btn.destroy();
        });
    });
    describe('Error handling', function() {
        it('rejects operation with no features', function() {
            var btn = Ext.create(
                'BasiGX.view.button.SpatialOperatorDifference', {
                    targetVectorLayer: new ol.layer.Vector({
                        source: new ol.source.Vector()
                    }),
                    selectionVectorLayer: new ol.layer.Vector({
                        source: new ol.source.Vector()
                    })
                }
            );
            expect(btn.targetVectorLayer.getSource().getFeatures().length).
                to.eql(0);
            btn.doProcess();
            expect(btn.targetVectorLayer.getSource().getFeatures().length).
                to.eql(0);
            btn.destroy();
        });
    });
    describe('Handler', function() {
        it('generates a valid difference of two geometries', function() {
            var btn = Ext.create(
                'BasiGX.view.button.SpatialOperatorDifference', {
                    targetVectorLayer: new ol.layer.Vector({
                        source: new ol.source.Vector()
                    }),
                    selectionVectorLayer: new ol.layer.Vector({
                        source: new ol.source.Vector()
                    }),
                    maxAllowedFeaturesForOperation: 2,
                    showSelectMasterSlaveFeatureDialog: false
                }
            );
            var feature = new ol.Feature({
                geometry: new ol.geom.Polygon(
                    [[[1, 1], [3, 1], [3, 3], [1, 3], [1, 1]]]
                )
            });
            var feature2 = new ol.Feature({
                geometry: new ol.geom.Polygon(
                    [[[1, 1], [2, 1], [2, 2], [1, 2], [1, 1]]]
                )
            });
            btn.getFeatureArray().push(
                feature,
                feature2
            );
            expect(btn.targetVectorLayer.getSource().getFeatures().length).
                to.eql(0);
            btn.doProcess();
            expect(btn.targetVectorLayer.getSource().getFeatures().length).
                to.eql(1);
            btn.destroy();
        });
    });
});
