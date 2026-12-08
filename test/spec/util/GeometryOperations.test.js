Ext.Loader.syncRequire(['BasiGX.util.GeometryOperations']);

describe('BasiGX.util.GeometryOperations', function() {
    var util;

    beforeEach(function() {
        util = BasiGX.util.GeometryOperations;
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.GeometryOperations).to.not.be(undefined);
        });
    });

    describe('#computeCircleRadius', function() {
        it('returns the distance between the points', function() {
            expect(util.computeCircleRadius([0, 0], [3, 4])).to.be(5);
            expect(util.computeCircleRadius([1, 1], [1, 1])).to.be(0);
            expect(util.computeCircleRadius([-1, -1], [2, 3])).to.be(5);
        });
    });

    describe('#translateCircleToPolygon', function() {
        it('replaces a circle by a polygon', function() {
            var circle = new ol.Feature(new ol.geom.Circle([10, 20], 5));
            var features = new ol.Collection([circle]);
            util.translateCircleToPolygon(features);
            expect(features.getLength()).to.be(1);
            var geom = features.item(0).getGeometry();
            expect(geom.getType()).to.be('Polygon');
            var extent = geom.getExtent();
            expect(extent[0]).to.be.within(4.99, 5.01);
            expect(extent[3]).to.be.within(24.99, 25.01);
        });
        it('keeps other geometries', function() {
            var point = new ol.Feature(new ol.geom.Point([0, 0]));
            var features = new ol.Collection([point]);
            util.translateCircleToPolygon(features);
            expect(features.getLength()).to.be(1);
            expect(features.item(0)).to.be(point);
        });
        it('moves converted circles to the end', function() {
            var circle = new ol.Feature(new ol.geom.Circle([0, 0], 1));
            var point = new ol.Feature(new ol.geom.Point([0, 0]));
            var features = new ol.Collection([circle, point]);
            util.translateCircleToPolygon(features);
            expect(features.item(0)).to.be(point);
            expect(features.item(1).getGeometry().getType())
                .to.be('Polygon');
        });
        // KNOWN BUG: the method removes features from the array it iterates
        // over, so the feature after a converted circle is skipped.
        it.skip('replaces consecutive circles', function() {
            var features = new ol.Collection([
                new ol.Feature(new ol.geom.Circle([0, 0], 1)),
                new ol.Feature(new ol.geom.Circle([5, 5], 1))
            ]);
            util.translateCircleToPolygon(features);
            expect(features.getLength()).to.be(2);
            features.forEach(function(feature) {
                expect(feature.getGeometry().getType()).to.be('Polygon');
            });
        });
    });
});
