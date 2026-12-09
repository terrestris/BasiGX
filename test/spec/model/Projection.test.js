Ext.Loader.syncRequire(['BasiGX.model.Projection']);

describe('BasiGX.model.Projection', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.model.Projection).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var rec = Ext.create('BasiGX.model.Projection', {});
            expect(rec).to.be.a(BasiGX.model.Projection);
            rec.destroy();
        });
    });

    describe('Fields', function() {
        it('uses the numeric code as id', function() {
            var rec = Ext.create('BasiGX.model.Projection', {
                code: '25832',
                name: 'ETRS89 / UTM zone 32N',
                unit: 'metre',
                bbox: [55.47, 5.05, 47.27, 15.04]
            });
            expect(rec.getId()).to.be(25832);
            expect(rec.get('code')).to.be(25832);
            expect(rec.get('name')).to.be('ETRS89 / UTM zone 32N');
            expect(rec.get('bbox')).to.eql([55.47, 5.05, 47.27, 15.04]);
            rec.destroy();
        });
    });
});
