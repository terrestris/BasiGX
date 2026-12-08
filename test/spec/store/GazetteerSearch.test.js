Ext.Loader.syncRequire(['BasiGX.store.GazetteerSearch']);

describe('BasiGX.store.GazetteerSearch', function() {
    var store;

    beforeEach(function() {
        store = Ext.create('BasiGX.store.GazetteerSearch');
    });

    afterEach(function() {
        store.destroy();
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.store.GazetteerSearch).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            expect(store).to.be.a(BasiGX.store.GazetteerSearch);
        });
        it('can be created by its alias', function() {
            var byAlias = Ext.ClassManager.instantiateByAlias(
                'store.basigx-gazetteersearch'
            );
            expect(byAlias).to.be.a(BasiGX.store.GazetteerSearch);
            byAlias.destroy();
        });
    });

    describe('Proxy', function() {
        it('queries nominatim as json', function() {
            var proxy = store.getProxy();
            expect(proxy.getUrl()).to.be('https://nominatim.openstreetmap.org');
            expect(proxy.getExtraParams().format).to.be('json');
            expect(proxy.getExtraParams().bounded).to.be(1);
        });
    });

    describe('Records', function() {
        it('converts the nominatim fields', function() {
            store.loadData([{
                place_id: 123,
                osm_id: '456',
                lat: '50.7',
                lon: '7.1',
                boundingbox: ['50.6', '50.8', '7.0', '7.2'],
                type: 'city'
            }]);
            var rec = store.getAt(0);
            expect(rec.get('place_id')).to.be('123');
            expect(rec.get('osm_id')).to.be(456);
            expect(rec.get('lat')).to.be(50.7);
            expect(rec.get('boundingbox')).to.have.length(4);
            expect(rec.get('type')).to.be('city');
        });
    });
});
