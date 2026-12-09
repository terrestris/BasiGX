Ext.Loader.syncRequire(['BasiGX.util.Digitize']);

describe('BasiGX.util.Digitize', function() {
    var util;

    beforeEach(function() {
        util = BasiGX.util.Digitize;
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Digitize).to.not.be(undefined);
        });
    });

    describe('#getFeatureFromClone', function() {
        var a;
        var b;
        var collection;

        beforeEach(function() {
            a = new ol.Feature(new ol.geom.Point([1, 2]));
            b = new ol.Feature(new ol.geom.Point([3, 4]));
            collection = new ol.Collection([a, b]);
        });

        it('finds the feature with the same geometry', function() {
            var clone = b.clone();
            expect(util.getFeatureFromClone(collection, clone)).to.be(b);
        });
        it('returns undefined if no geometry matches', function() {
            var other = new ol.Feature(new ol.geom.Point([5, 6]));
            expect(util.getFeatureFromClone(collection, other))
                .to.be(undefined);
        });
        it('compares ids if both features have one', function() {
            a.setId('a');
            var sameGeomOtherId = new ol.Feature(new ol.geom.Point([1, 2]));
            sameGeomOtherId.setId('x');
            expect(util.getFeatureFromClone(collection, sameGeomOtherId))
                .to.be(undefined);
            var sameGeomSameId = new ol.Feature(new ol.geom.Point([1, 2]));
            sameGeomSameId.setId('a');
            expect(util.getFeatureFromClone(collection, sameGeomSameId))
                .to.be(a);
        });
        it('ignores ids if only one feature has one', function() {
            a.setId('a');
            var clone = new ol.Feature(new ol.geom.Point([1, 2]));
            expect(util.getFeatureFromClone(collection, clone)).to.be(a);
        });
    });

    describe('#stringDivider', function() {
        it('returns short strings unchanged', function() {
            expect(util.stringDivider('short', 10, '\n')).to.be('short');
        });
        it('breaks at spaces', function() {
            expect(util.stringDivider('hello big world', 8, '\n'))
                .to.be('hello\nbig\nworld');
        });
        it('breaks after hyphens and keeps them', function() {
            expect(util.stringDivider('foo-bar', 5, '\n'))
                .to.be('foo-\nbar');
        });
        it('hyphenates words without break opportunity', function() {
            expect(util.stringDivider('abcdefgh', 4, '|'))
                .to.be('abcde-|fgh');
        });
    });
});
