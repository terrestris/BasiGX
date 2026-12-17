Ext.Loader.syncRequire(['BasiGX.store.Projections']);

describe('BasiGX.store.Projections', function() {
    var store;

    beforeEach(function() {
        store = BasiGX.store.Projections;
        store.removeAll();
    });

    afterEach(function() {
        store.removeAll();
    });

    describe('Basics', function() {
        it('is a singleton store', function() {
            expect(store).to.be.an(Ext.data.Store);
            expect(store.getModel()).to.be(BasiGX.model.Projection);
        });
    });

    describe('Usage', function() {
        it('finds projections by their code', function() {
            store.loadData([
                {code: 4326, name: 'WGS 84'},
                {code: 3857, name: 'WGS 84 / Pseudo-Mercator'}
            ]);
            expect(store.getCount()).to.be(2);
            expect(store.getById(3857).get('name'))
                .to.be('WGS 84 / Pseudo-Mercator');
            expect(store.getById(1)).to.be(null);
        });
    });
});
