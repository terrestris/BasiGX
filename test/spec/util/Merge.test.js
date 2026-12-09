Ext.Loader.syncRequire(['BasiGX.util.Merge']);

describe('BasiGX.util.Merge', function() {
    var util;

    beforeEach(function() {
        util = BasiGX.util.Merge;
    });

    /**
     * Creates a fake merge window with the given mapping.
     *
     * @param {Object} mapping Original attribute names as keys, the selected
     *     values of the combos as values.
     * @return {Object} An object with a `query` method like a window.
     */
    function fakeMappingWindow(mapping) {
        var combos = [];
        Ext.Object.each(mapping, function(original, value) {
            var label = {text: original};
            var row = {
                down: function() {
                    return label;
                }
            };
            combos.push({
                getValue: function() {
                    return value;
                },
                up: function() {
                    return row;
                }
            });
        });
        return {
            query: function(selector) {
                return selector === 'combo' ? combos : [];
            }
        };
    }

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Merge).to.not.be(undefined);
        });
    });

    describe('#extractSchema', function() {
        var layer;

        beforeEach(function() {
            var f1 = new ol.Feature({
                geometry: new ol.geom.Point([0, 0]),
                name: 'a',
                id: 1,
                height: 3
            });
            var f2 = new ol.Feature({
                geometry: new ol.geom.Point([1, 1]),
                name: 'b',
                type: 'tree',
                empty: undefined
            });
            layer = new ol.layer.Vector({
                source: new ol.source.Vector({features: [f1, f2]})
            });
        });

        it('returns the sorted attribute names of all features', function() {
            expect(util.extractSchema(layer))
                .to.eql(['height', 'name', 'type']);
        });
        it('accepts custom ignore fields', function() {
            expect(util.extractSchema(layer, ['name']))
                .to.eql(['height', 'id', 'type']);
        });
    });

    describe('#extractMapping', function() {
        it('maps the original names to the selected values', function() {
            var win = fakeMappingWindow({name: 'title', height: null});
            expect(util.extractMapping(win))
                .to.eql({name: 'title', height: null});
        });
    });

    describe('#extractMappedFields', function() {
        it('returns the selected values only', function() {
            var win = fakeMappingWindow({
                name: 'title',
                height: null,
                type: 'kind'
            });
            expect(util.extractMappedFields(win)).to.eql(['title', 'kind']);
        });
    });

    describe('#extractToCopyAttributes', function() {
        it('returns the selected attributes of the multiselect', function() {
            var store = Ext.create('Ext.data.Store', {
                fields: ['field1'],
                data: [{field1: 'a'}, {field1: 'b'}]
            });
            var win = {
                down: function() {
                    return {
                        getSelected: function() {
                            return store.getRange();
                        }
                    };
                }
            };
            expect(util.extractToCopyAttributes(win)).to.eql(['a', 'b']);
            store.destroy();
        });
    });

    describe('#convertFeature', function() {
        it('maps, copies and initializes attributes', function() {
            var geom = new ol.geom.Point([5, 5]);
            var feature = new ol.Feature({
                geometry: geom,
                title: 'Linden',
                kind: '',
                height: 12
            });
            feature.setId(7);
            var mapping = {name: 'title', type: 'kind'};
            var got = util.convertFeature(
                feature, mapping, ['height'], ['name', 'type', 'other']
            );
            expect(got).to.not.be(feature);
            expect(got.getGeometry()).to.be(geom);
            expect(got.getId()).to.be('converted_7');
            expect(got.get('name')).to.be('Linden');
            expect(got.get('type')).to.be(null);
            expect(got.get('other')).to.be(null);
            expect(got.get('height')).to.be(12);
            expect(got.get('title')).to.be(undefined);
        });
    });
});
