Ext.Loader.syncRequire(['BasiGX.olExt.TransformInteraction']);

describe('BasiGX.olExt.TransformInteraction', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.olExt.TransformInteraction).to.not.be(undefined);
        });
        it('defines ol.interaction.Transform', function() {
            expect(ol.interaction.Transform).to.be.a('function');
        });
    });

    describe('Usage', function() {
        var testObjs;

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects();
        });

        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });

        it('draws handles for a selected feature', function() {
            var feature = new ol.Feature(new ol.geom.Polygon(
                [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]
            ));
            var interaction = new ol.interaction.Transform({
                features: new ol.Collection([feature])
            });
            testObjs.map.addInteraction(interaction);
            interaction.select(feature, true);
            var handles = interaction.overlayLayer_.getSource().getFeatures();
            expect(handles.length).to.be.greaterThan(1);
            interaction.setActive(false);
            expect(interaction.getActive()).to.be(false);
            expect(interaction.overlayLayer_.getVisible()).to.be(false);
            testObjs.map.removeInteraction(interaction);
        });

        it('can be added to and removed from a map', function() {
            var features = new ol.Collection([
                new ol.Feature(new ol.geom.Point([0, 0]))
            ]);
            var interaction = new ol.interaction.Transform({
                features: features
            });
            expect(interaction).to.be.an(ol.interaction.Pointer);
            testObjs.map.addInteraction(interaction);
            expect(testObjs.map.getInteractions().getArray())
                .to.contain(interaction);
            // the handles are hidden from the layer switcher
            expect(interaction.overlayLayer_.get(
                BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER
            )).to.be(false);
            testObjs.map.removeInteraction(interaction);
            expect(testObjs.map.getInteractions().getArray())
                .to.not.contain(interaction);
        });
    });
});
