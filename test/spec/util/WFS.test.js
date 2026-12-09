Ext.Loader.syncRequire(['BasiGX.util.WFS']);

describe('BasiGX.util.WFS', function() {
    var WfsUtil = BasiGX.util.WFS;
    describe('Basics', function() {
        it('is defined', function() {
            expect(WfsUtil).to.not.be(undefined);
        });
    });

    describe('Static methods', function() {

        var map;
        var testObjs;
        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects();
            map = testObjs.map;
        });
        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });

        var simpleFilterStart = [
            '<ogc:Filter',
            ' xmlns:ogc="http://www.opengis.net/ogc">'
        ].join('');
        var complexFilterStart = [
            '<ogc:Filter xmlns:ogc="http://www.opengis.net/ogc"',
            ' xmlns:gml="http://www.opengis.net/gml"',
            ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"',
            ' xmlns:xlink="http://www.w3.org/1999/xlink">'
        ].join('');
        var isLike1 = [
            '  <ogc:PropertyIsLike wildCard="*" singleChar="%" escape="!">',
            '    <ogc:PropertyName>HUMPTY</ogc:PropertyName>',
            '    <ogc:Literal>DUMPTY</ogc:Literal>',
            '  </ogc:PropertyIsLike>'
        ].join('');
        var isLike2 = [
            '  <ogc:PropertyIsLike wildCard="*" singleChar="%" escape="!">',
            '    <ogc:PropertyName>FOO</ogc:PropertyName>',
            '    <ogc:Literal>BAR</ogc:Literal>',
            '  </ogc:PropertyIsLike>'
        ].join('');
        var filterEnd = '</ogc:Filter>';

        var isLike1Wrapped = [
            complexFilterStart,
            isLike1,
            filterEnd
        ].join('');

        describe('#unwrapFilter', function() {
            it('is defined', function() {
                expect(WfsUtil.unwrapFilter).to.not.be(undefined);
            });
            it('is a function', function() {
                expect(WfsUtil.unwrapFilter).to.be.a('function');
            });
            it('removes <ogc:Filter> tag', function() {
                var got = WfsUtil
                    .unwrapFilter(isLike1Wrapped);
                expect(got).to.eql(isLike1);
            });
            it('does not care about attributes', function() {
                var inputs = [
                    '<ogc:Filter>foo-bar</ogc:Filter>',
                    '<ogc:Filter a>foo-bar</ogc:Filter>',
                    '<ogc:Filter a="b">foo-bar</ogc:Filter>',
                    '<ogc:Filter a="b" c="d">foo-bar</ogc:Filter>',
                    '<ogc:Filter   a="b"    c="d"    >foo-bar</ogc:Filter>'
                ];
                inputs.forEach(function(input) {
                    var got = WfsUtil.unwrapFilter(input);
                    expect(got).to.eql('foo-bar');
                });
            });
            it('returns non-filters untouched', function() {
                var got = WfsUtil.unwrapFilter('foo-bar');
                expect(got).to.eql('foo-bar');
            });
        });

        describe('#getFilterPrefix', function() {
            it('is defined', function() {
                expect(WfsUtil.getFilterPrefix).to.not.be(undefined);
            });
            it('is a function', function() {
                expect(WfsUtil.getFilterPrefix).to.be.a('function');
            });
            it('get the actual <ogc:Filter> tag', function() {
                var got = WfsUtil.getFilterPrefix(
                    isLike1Wrapped
                );
                expect(got).to.eql(complexFilterStart);
            });
            it('keeps actual attributes', function() {
                var inputs = [
                    '<ogc:Filter>foo-bar</ogc:Filter>',
                    '<ogc:Filter a>foo-bar</ogc:Filter>',
                    '<ogc:Filter a="b">foo-bar</ogc:Filter>',
                    '<ogc:Filter a="b" c="d">foo-bar</ogc:Filter>',
                    '<ogc:Filter   a="b"    c="d"    >foo-bar</ogc:Filter>'
                ];
                var expecteds = [
                    '<ogc:Filter>',
                    '<ogc:Filter a>',
                    '<ogc:Filter a="b">',
                    '<ogc:Filter a="b" c="d">',
                    '<ogc:Filter   a="b"    c="d"    >'
                ];
                inputs.forEach(function(input, idx) {
                    var got = WfsUtil.getFilterPrefix(input);
                    expect(got).to.eql(expecteds[idx]);
                });
            });
            it('returns empty string for non-filters', function() {
                var got = WfsUtil.getFilterPrefix('foo-bar');
                expect(got).to.eql('');
            });
        });

        describe('#combineFilters', function() {
            it('is defined', function() {
                expect(WfsUtil.combineFilters).to.not.be(undefined);
            });
            it('is a function', function() {
                expect(WfsUtil.combineFilters).to.be.a('function');
            });
            it('wraps in <ogc:Filter>', function() {
                var filters = [isLike1, isLike2];
                var got = WfsUtil.combineFilters(filters);
                var expStart = Ext.String.startsWith(got, simpleFilterStart);
                expect(expStart).to.be(true);
                expect((/<\/ogc:Filter>$/g).test(got)).to.be(true);
            });
            it('joins using in <ogc:And>', function() {
                var filters = [isLike1, isLike2];
                var got = WfsUtil.combineFilters(filters);
                var containsOpening = (/<ogc:And>/g).test(got);
                var containsClosing = (/<\/ogc:And>/g).test(got);
                expect(containsOpening).to.be(true);
                expect(containsClosing).to.be(true);
            });
            it('can join using <ogc:Or>', function() {
                var filters = [isLike1, isLike2];
                var got = WfsUtil
                    .combineFilters(filters, 'Or');
                var containsOpening = (/<ogc:Or>/g).test(got);
                var containsClosing = (/<\/ogc:Or>/g).test(got);
                expect(containsOpening).to.be(true);
                expect(containsClosing).to.be(true);
            });
            it('optionally does not wrap in <ogc:Filter>', function() {
                var filters = [isLike1, isLike2];
                var got = WfsUtil.combineFilters(
                    filters, 'And', ''
                );
                var expStart = Ext.String.startsWith(got, simpleFilterStart);
                expect(expStart).to.be(false);
                expect((/^<ogc:And>/g).test(got)).to.be(true);
                expect((/<\/ogc:And>$/g).test(got)).to.be(true);
            });
            it('optionally wraps in custom <ogc:Filter>', function() {
                var filters = [isLike1, isLike2];
                var got = WfsUtil.combineFilters(
                    filters, 'And', complexFilterStart
                );
                var expStart = Ext.String.startsWith(got, complexFilterStart);
                expect(expStart).to.be(true);
                expect((/<\/ogc:Filter>$/g).test(got)).to.be(true);
            });
        });

        describe('#getBboxFilter', function() {
            it('returns combined bbox aand intersects filter', function() {
                var got = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4]
                );
                expect((/ogc:BBOX/).test(got)).to.be(true);
                expect((/\/ogc:BBOX/).test(got)).to.be(true);
                expect((/ogc:Intersects/).test(got)).to.be(true);
                expect((/\/ogc:Intersects/).test(got)).to.be(true);
                expect((/ogc:And/).test(got)).to.be(true);
                expect((/\/ogc:And/).test(got)).to.be(true);
            });

            it('returns only bbox filter, if told so', function() {
                var got = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'bbox'
                );
                expect((/ogc:BBOX/).test(got)).to.be(true);
                expect((/\/ogc:BBOX/).test(got)).to.be(true);
                expect((/ogc:Intersects/).test(got)).to.be(false);
                expect((/\/ogc:Intersects/).test(got)).to.be(false);
                expect((/ogc:And/).test(got)).to.be(false); // no And!
                expect((/\/ogc:And/).test(got)).to.be(false);
            });

            it('returns only intersects filter, if told so', function() {
                var got = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'intersects'
                );
                expect((/ogc:BBOX/).test(got)).to.be(false);
                expect((/\/ogc:BBOX/).test(got)).to.be(false);
                expect((/ogc:Intersects/).test(got)).to.be(true);
                expect((/\/ogc:Intersects/).test(got)).to.be(true);
                expect((/ogc:And/).test(got)).to.be(false); // no And!
                expect((/\/ogc:And/).test(got)).to.be(false);
            });

            it('types are case insensitive', function() {
                var got1 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'intersects'
                );
                var got2 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'intERSecTS'
                );
                var got3 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'INTERSECTS'
                );
                expect(got1).to.be(got2);
                expect(got2).to.be(got3);

                got1 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'bbox'
                );
                got2 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'bBOx'
                );
                got3 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'BBOX'
                );
                expect(got1).to.be(got2);
                expect(got2).to.be(got3);

                got1 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'both'
                );
                got2 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'bOtH'
                );
                got3 = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'BOTH'
                );
                expect(got1).to.be(got2);
                expect(got2).to.be(got3);
            });

            it('defaults has default type both', function() {
                var defaultType = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4]
                );
                var both = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'both'
                );
                expect(defaultType).to.be(both);
            });

            it('unrecognised type falls back toty pe both', function() {
                var unknownType = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'Francisco Scaramanga'
                );
                var both = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4], 'both'
                );
                expect(unknownType).to.be(both);
            });

            it('includes the correct propertyName', function() {
                var got = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4]
                );
                expect((/<ogc:PropertyName>humpty<\/ogc:PropertyName>/g)
                    .test(got)).to.be(true);
            });

            it('includes the correct projection', function() {
                var got = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4]
                );
                expect((/srsName="EPSG:3857"/g).test(got)).to.be(true);
            });

            it('includes the correct extent', function() {
                var got = WfsUtil.getBboxFilter(
                    map, 'humpty', [1, 2, 3, 4]
                );
                expect((/gml:lowerCorner>1 2<\/gml:lowerCorner/g)
                    .test(got)).to.be(true);
                expect((/gml:upperCorner>3 4<\/gml:upperCorner/g)
                    .test(got)).to.be(true);
            });
        });

        describe('#getAttributeLikeFilter', function() {
            it('returns an attribute filter', function() {
                var got = WfsUtil.getAttributeLikeFilter(
                    ['a', 'b'], 'foo'
                );
                expect((/<PropertyIsLike/).test(got)).to.be(true);
                expect(got.match(/<PropertyIsLike/g).length).to.be(2);
                expect((/<\/PropertyIsLike/).test(got)).to.be(true);
                expect(got.match(/<\/PropertyIsLike/g).length).to.be(2);
                expect((/<PropertyName>a<\/PropertyName>/).test(got)).to.be(true);
                expect((/<PropertyName>b<\/PropertyName>/).test(got)).to.be(true);
                expect(got.match(/<Literal>\*foo\*<\/Literal>/g).length).to.be(2);
            });

            it('returns Or-combined filters by default', function() {
                var got = WfsUtil.getAttributeLikeFilter(
                    ['a', 'b'], 'foo'
                );
                expect((/ogc:Or/).test(got)).to.be(true);
                expect((/\/ogc:Or/).test(got)).to.be(true);
                expect((/ogc:And/).test(got)).to.be(false);
                expect((/\/ogc:And/).test(got)).to.be(false);
            });

            it('can be made to combine filters with And', function() {
                var got = WfsUtil.getAttributeLikeFilter(
                    ['a', 'b'], 'foo', 'And'
                );
                expect((/ogc:Or/).test(got)).to.be(false);
                expect((/\/ogc:Or/).test(got)).to.be(false);
                expect((/ogc:And/).test(got)).to.be(true);
                expect((/\/ogc:And/).test(got)).to.be(true);
            });

            it('is case insensitive by default', function() {
                var got = WfsUtil.getAttributeLikeFilter(
                    ['a', 'b'], 'foo'
                );
                expect((/matchCase="false"/).test(got)).to.be(true);
            });

            it('can be made case sensitive', function() {
                var got = WfsUtil.getAttributeLikeFilter(
                    ['a', 'b'], 'foo', 'Or', true
                );
                expect((/matchCase="true"/).test(got)).to.be(true);
            });

            it('uses "ogc" as ogc namespace alias by default', function() {
                var got = WfsUtil.getAttributeLikeFilter(
                    ['a', 'b'], 'foo'
                );
                expect((/ogc:/).test(got)).to.be(true);
            });

            it('can be made to use a different ogc namespace alias', function() {
                var got = WfsUtil.getAttributeLikeFilter(
                    ['a', 'b'], 'foo', 'Or', false, 'bar'
                );
                expect((/bar:/).test(got)).to.be(true);
            });
        });

        describe('#getOgcFromCqlFilter', function() {
            it('returns undefined on undefined input', function() {
                var filter = WfsUtil.getOgcFromCqlFilter();
                expect(filter).to.be(undefined);
            });

            it('can parse >= filters', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp >= 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse > filters', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp > 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse = filters', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp = 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse != filters', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp != 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse <= filters', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp <= 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse < filters', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp < 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse LIKE filters', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp LiKe 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse IN filters', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp In 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('returns undefined on unexpected operator', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp <=> 7');
                expect(filter).to.be(undefined);
            });

            it('can parse >= filters without whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp>=7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse > filters without whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp>7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse = filters without whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp=7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse != filters without whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp!=7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse <= filters without whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp<=7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse < filters without whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp<7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse LIKE filters without whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('somePropLiKe7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse IN filters without whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('somePropIn7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });

            it('returns undefined on invalid number of parameters', function() {
                var filter = BasiGX.util.WFS
                    .getOgcFromCqlFilter('someProp = 6 seven');
                expect(filter).to.not.be.a('string');
                expect(filter).to.be(undefined);
            });
            it('returns undefined on invalid number of parameters', function() {
                var filter = BasiGX.util.WFS
                    .getOgcFromCqlFilter('someProp =    ');
                expect(filter).to.not.be.a('string');
                expect(filter).to.be(undefined);
            });

            it('can parse = filters with leading whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('   someProp = 7');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse = filters with trailing whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('someProp = 7   ');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
            it('can parse = filters with lots of whitespace', function() {
                var filter = WfsUtil.getOgcFromCqlFilter('    someProp= 7    ');
                expect(filter).to.not.be(undefined);
                expect(filter).to.be.an('string');
            });
        });

        describe('#getTimeFilterParts', function() {
            var rePropIsGTE = /ogc:PropertyIsGreaterThanOrEqualTo/;
            var rePropIsLTE = /ogc:PropertyIsLessThanOrEqualTo/;
            var rePropNameA = /<ogc:PropertyName>a<\/ogc:PropertyName>/;
            var rePropNameB = /<ogc:PropertyName>b<\/ogc:PropertyName>/;
            var reLiteral1999 = /<ogc:Literal>1999-11-27<\/ogc:Literal>/;
            var reLiteral2000 = /<ogc:Literal>2000-11-27<\/ogc:Literal>/;
            var reLiteral2001 = /<ogc:Literal>2001-11-27<\/ogc:Literal>/;
            var reLiteral2002 = /<ogc:Literal>2002-11-27<\/ogc:Literal>/;
            var layer = new ol.layer.Tile({
                source: new ol.source.TileWMS({
                    params: {
                        TIME: '1999-11-27/2000-11-27'
                    }
                })
            });

            it('returns filters for a WMS time layer', function() {
                var filters = WfsUtil.getTimeFilterParts(layer, 'a,b');
                expect(filters).to.be.an('array');
                expect(filters.length).to.be(2);

                // check lower boundary
                expect(rePropIsGTE.test(filters[0])).to.be(true);
                expect(rePropNameB.test(filters[0])).to.be(true);
                expect(reLiteral1999.test(filters[0])).to.be(true);

                // check upper boundary
                expect(rePropIsLTE.test(filters[1])).to.be(true);
                expect(rePropNameA.test(filters[1])).to.be(true);
                expect(reLiteral2000.test(filters[1])).to.be(true);
            });

            it('uses one dimension attribute for both if needed', function() {
                var filters = WfsUtil.getTimeFilterParts(layer, 'a');

                expect(filters).to.be.an('array');
                expect(filters.length).to.be(2);
                // check lower boundary
                expect(rePropIsGTE.test(filters[0])).to.be(true);
                expect(rePropNameA.test(filters[0])).to.be(true); // use 'a'
                expect(reLiteral1999.test(filters[0])).to.be(true);

                // check upper boundary
                expect(rePropIsLTE.test(filters[1])).to.be(true);
                expect(rePropNameA.test(filters[1])).to.be(true);
                expect(reLiteral2000.test(filters[1])).to.be(true);
            });

            it('returns undefined if no dimension attribute', function() {
                var filters = WfsUtil.getTimeFilterParts(layer);

                expect(filters).to.be(undefined);
            });

            it('returns undefined if no TIME & no fallback', function() {
                var l1 = new ol.layer.Tile({
                    source: new ol.source.TileWMS({
                        params: {} // No time param
                    })
                });
                var l2 = new ol.layer.Tile({
                    source: new ol.source.TileWMS({
                        // No params at all
                    })
                });
                var l3 = new ol.layer.Tile({
                    // unexpected source
                    source: new ol.source.OSM({})
                });

                var f1 = WfsUtil.getTimeFilterParts(l1);
                expect(f1).to.be(undefined);

                var f2 = WfsUtil.getTimeFilterParts(l2);
                expect(f2).to.be(undefined);

                var f3 = WfsUtil.getTimeFilterParts(l3);
                expect(f3).to.be(undefined);
            });

            it('can be configured to use a fallback', function() {
                var l = new ol.layer.Tile({
                    source: new ol.source.OSM({})
                });
                var filters = WfsUtil.getTimeFilterParts(
                    l, 'a', '2001-11-27/2002-11-27'
                );
                expect(filters).to.be.an('array');
                expect(filters.length).to.be(2);

                // check lower boundary
                expect(rePropIsGTE.test(filters[0])).to.be(true);
                expect(rePropNameA.test(filters[0])).to.be(true);
                expect(reLiteral2001.test(filters[0])).to.be(true);

                // check upper boundary
                expect(rePropIsLTE.test(filters[1])).to.be(true);
                expect(rePropNameA.test(filters[1])).to.be(true);
                expect(reLiteral2002.test(filters[1])).to.be(true);
            });

            it('can work with single part times (TIME)', function() {
                var l = new ol.layer.Tile({
                    source: new ol.source.TileWMS({
                        params: {
                            TIME: '1999-11-27'
                        }
                    })
                });
                var filters = WfsUtil.getTimeFilterParts(l, 'a');
                expect(filters).to.be.an('array');
                expect(filters.length).to.be(2);

                // check lower boundary
                expect(rePropIsGTE.test(filters[0])).to.be(true);
                expect(rePropNameA.test(filters[0])).to.be(true);
                expect(reLiteral1999.test(filters[0])).to.be(true);

                // check upper boundary
                expect(rePropIsLTE.test(filters[1])).to.be(true);
                expect(rePropNameA.test(filters[1])).to.be(true);
                expect(reLiteral1999.test(filters[1])).to.be(true);
            });

            it('can work with single part times (fallback)', function() {
                var l = new ol.layer.Tile({
                    source: new ol.source.OSM({})
                });
                var filters = WfsUtil.getTimeFilterParts(
                    l, 'a', '1999-11-27'
                );
                expect(filters).to.be.an('array');
                expect(filters.length).to.be(2);

                // check lower boundary
                expect(rePropIsGTE.test(filters[0])).to.be(true);
                expect(rePropNameA.test(filters[0])).to.be(true);
                expect(reLiteral1999.test(filters[0])).to.be(true);

                // check upper boundary
                expect(rePropIsLTE.test(filters[1])).to.be(true);
                expect(rePropNameA.test(filters[1])).to.be(true);
                expect(reLiteral1999.test(filters[1])).to.be(true);
            });
        });

        // unwrapFilter
        describe('#unwrapFilter', function() {
            var unwrapFilter = BasiGX.util.WFS.unwrapFilter;
            it('can unwrap non-namespaced filters', function() {
                var filter = '<Filter><Inside>Humpty</Inside></Filter>';
                var got = unwrapFilter(filter);
                var expected = '<Inside>Humpty</Inside>';
                expect(got).to.be(expected);
            });
            it('can unwrap namespaced filters', function() {
                var filter = '<ogc:Filter><Inside>Humpty</Inside></ogc:Filter>';
                var got = unwrapFilter(filter);
                var expected = '<Inside>Humpty</Inside>';
                expect(got).to.be(expected);
            });
            it('returns the input if not passed a filter', function() {
                var filter = '<Something>Dumpty</Something>';
                var got = unwrapFilter(filter);
                expect(got).to.be(filter);
            });
        }); // end of unwrapFilter

        // getFilterPrefix
        describe('#getFilterPrefix', function() {
            var getFilterPrefix = BasiGX.util.WFS.getFilterPrefix;
            it('can get the prefix if non-namespaced filter', function() {
                var filter = '<Filter><Inside>Humpty</Inside></Filter>';
                var got = getFilterPrefix(filter);
                var expected = '<Filter>';
                expect(got).to.be(expected);
            });
            it('can get the prefix if namespaced filter', function() {
                var filter = '<ogc:Filter><Inside>Humpty</Inside></ogc:Filter>';
                var got = getFilterPrefix(filter);
                var expected = '<ogc:Filter>';
                expect(got).to.be(expected);
            });
            it('ensures the prefix keeps any attributes (non-namespaced)', function() {
                var filter = '<Filter if="you" have="ghosts"><YouHaveEvrThng/></Filter>';
                var got = getFilterPrefix(filter);
                var expected = '<Filter if="you" have="ghosts">';
                expect(got).to.be(expected);
            });
            it('ensures the prefix keeps any attributes (namespaced)', function() {
                var filter = '<ogc:Filter if="you" have="ghosts"><YouHaveEvrThng/></ogc:Filter>';
                var got = getFilterPrefix(filter);
                var expected = '<ogc:Filter if="you" have="ghosts">';
                expect(got).to.be(expected);
            });
            it('returns an empty string if not passed a filter', function() {
                var filter = '<Something>Dumpty</Something>';
                var got = getFilterPrefix(filter);
                var expected = '';
                expect(got).to.be(expected);
            });
        }); // end of getFilterPrefix

    });


    describe('Filter composition and requests', function() {
        var filterStart = '<ogc:Filter xmlns:ogc="http://www.opengis.net/ogc">';
        var eqFilter = '<ogc:PropertyIsEqualTo>' +
            '<ogc:PropertyName>type</ogc:PropertyName>' +
            '<ogc:Literal>oak</ogc:Literal>' +
            '</ogc:PropertyIsEqualTo>';
        var likeFilter = '<ogc:PropertyIsLike wildCard="*" singleChar="."' +
            ' escape="!"><ogc:PropertyName>name</ogc:PropertyName>' +
            '<ogc:Literal>A*</ogc:Literal></ogc:PropertyIsLike>';
        var ajaxStub;
        var testObjs;
        var mapComponentStub;
        var oldNamespaces;
        var oldNamespaceUris;

        beforeEach(function() {
            ajaxStub = sinon.stub(Ext.Ajax, 'request').returns('request');
            testObjs = TestUtil.setupTestObjects();
            // other specs may leave map components behind, use ours
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            oldNamespaces = BasiGX.util.Namespace.namespaces;
            oldNamespaceUris = BasiGX.util.Namespace.namespaceUris;
            BasiGX.util.Namespace.setup({forest: 'http://example.com/forest'});
        });

        afterEach(function() {
            ajaxStub.restore();
            mapComponentStub.restore();
            TestUtil.teardownTestObjects(testObjs);
            BasiGX.util.Namespace.namespaces = oldNamespaces;
            BasiGX.util.Namespace.namespaceUris = oldNamespaceUris;
        });

        describe('#insertFilter', function() {
            it('adds filters to an existing filter', function() {
                var got = WfsUtil.insertFilter(
                    filterStart + eqFilter + '</ogc:Filter>',
                    'Or',
                    [likeFilter]
                );
                expect(got).to.be(
                    filterStart + '<ogc:Or>' + eqFilter + likeFilter +
                    '</ogc:Or></ogc:Filter>'
                );
            });
            it('accepts a single additional filter', function() {
                var got = WfsUtil.insertFilter(
                    '<Filter>' + eqFilter + '</Filter>', 'And', likeFilter
                );
                expect(got).to.contain('<ogc:And>' + eqFilter + likeFilter);
                expect(got.indexOf('<Filter>')).to.be(0);
            });
            it('returns the input if it is no filter', function() {
                expect(WfsUtil.insertFilter(eqFilter, 'And', [likeFilter]))
                    .to.be(eqFilter);
            });
        });

        describe('#mergeFilterWithSldFilters', function() {
            it('returns the filter without SLD filters', function() {
                var filter = filterStart + eqFilter + '</ogc:Filter>';
                expect(WfsUtil.mergeFilterWithSldFilters(filter, []))
                    .to.be(filter);
                expect(WfsUtil.mergeFilterWithSldFilters(filter))
                    .to.be(filter);
            });
            it('adds the or-combined SLD filters', function() {
                var filter = filterStart + eqFilter + '</ogc:Filter>';
                var got = WfsUtil.mergeFilterWithSldFilters(filter, [
                    '<ogc:Filter>' + likeFilter + '</ogc:Filter>',
                    likeFilter
                ]);
                expect(got).to.be(
                    filterStart + '<ogc:And>' + eqFilter +
                    '<ogc:Or>' + likeFilter + likeFilter + '</ogc:Or>' +
                    '</ogc:And></ogc:Filter>'
                );
            });
        });

        describe('#getTimeAndSldCompliantFilter', function() {
            var layer;

            beforeEach(function() {
                layer = new ol.layer.Image({
                    source: new ol.source.ImageWMS({
                        url: 'http://example.com/wms',
                        params: {
                            LAYERS: 'forest:trees',
                            TIME: '2020-01-01/2020-12-31'
                        }
                    })
                });
            });

            it('combines time filter and bbox', function() {
                var got = WfsUtil.getTimeAndSldCompliantFilter(
                    layer, 'date', [], testObjs.map, 'the_geom',
                    [0, 1, 2, 3]
                );
                expect(got.indexOf(filterStart)).to.be(0);
                expect(got).to.contain('<ogc:And>');
                expect(got).to.contain('<ogc:Literal>2020-01-01</ogc:Literal>');
                expect(got).to.contain('<ogc:Literal>2020-12-31</ogc:Literal>');
                expect(got).to.contain(
                    '<ogc:PropertyName>the_geom</ogc:PropertyName>'
                );
                expect(got).to.contain('<gml:upperCorner>2 3</gml:upperCorner>');
            });
            it('uses the map component without map', function() {
                var got = WfsUtil.getTimeAndSldCompliantFilter(
                    layer, 'date', [], null, 'geom', [0, 0, 1, 1]
                );
                expect(got).to.contain('srsName="EPSG:3857"');
            });
            it('works without time dimension and extent', function() {
                var got = WfsUtil.getTimeAndSldCompliantFilter(
                    layer, null, [likeFilter], testObjs.map
                );
                // no time and bbox filter: only the SLD filter remains
                expect(got).to.be(filterStart + likeFilter + '</ogc:Filter>');
            });
        });

        describe('#executeWfsGetFeature', function() {
            it('posts a GetFeature request', function() {
                var success = function() {};
                var failure = function() {};
                var scope = {};
                var got = WfsUtil.executeWfsGetFeature(
                    'http://example.com/wfs', null, 'EPSG:3857',
                    ['name', 'height'], 'the_geom', '<ogc:Filter/>', 50,
                    success, failure, scope, 'a:1', 'forest:trees'
                );
                expect(got).to.be('request');
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be('http://example.com/wfs');
                expect(opts.method).to.be('POST');
                expect(opts.success).to.be(success);
                expect(opts.failure).to.be(failure);
                expect(opts.scope).to.be(scope);
                var xml = opts.xmlData;
                expect(xml).to.contain(
                    'xmlns:forest="http://example.com/forest"'
                );
                expect(xml).to.contain('maxFeatures="50"');
                expect(xml).to.contain('viewParams="a:1"');
                expect(xml).to.contain(
                    '<wfs:PropertyName>name</wfs:PropertyName>' +
                    '<wfs:PropertyName>height</wfs:PropertyName>' +
                    '<wfs:PropertyName>the_geom</wfs:PropertyName>'
                );
                expect(xml).to.contain('<ogc:Filter/>');
            });
            it('uses defaults and the layer for the feature type', function() {
                var layer = new ol.layer.Image({
                    source: new ol.source.ImageWMS({
                        url: 'http://example.com/wms',
                        params: {LAYERS: 'forest:trees'}
                    })
                });
                WfsUtil.executeWfsGetFeature(
                    'http://example.com/wfs', layer, 'EPSG:3857', ['name'],
                    null, ''
                );
                var xml = ajaxStub.firstCall.args[0].xmlData;
                expect(xml).to.contain('typeName="forest:trees"');
                expect(xml).to.contain('maxFeatures="1000"');
                expect(xml).to.contain('viewParams=""');
                expect(xml).to.contain(
                    '<wfs:PropertyName>geom</wfs:PropertyName>'
                );
            });
        });

        describe('#getFullFilterAndApplyIt', function() {
            var spatialFilter = filterStart + eqFilter + '</ogc:Filter>';

            it('requests the WFS of an image WMS layer', function() {
                var layer = new ol.layer.Image({
                    source: new ol.source.ImageWMS({
                        url: 'http://example.com/wms',
                        params: {LAYERS: 'forest:trees'}
                    }),
                    displayColumns: ['name'],
                    geomFieldName: 'the_geom'
                });
                var loadingSpy = sinon.spy(testObjs.mapComponent, 'setLoading');
                WfsUtil.getFullFilterAndApplyIt(
                    layer, spatialFilter, [likeFilter], []
                );
                var opts = ajaxStub.firstCall.args[0];
                expect(loadingSpy.calledWith(true)).to.be(true);
                expect(opts.url).to.be('http://example.com/wms');
                expect(opts.xmlData).to.contain(likeFilter);
                expect(opts.xmlData).to.contain(
                    '<wfs:PropertyName>the_geom</wfs:PropertyName>'
                );
            });
            it('requests the WFS of a tiled WMS layer', function() {
                var layer = new ol.layer.Tile({
                    source: new ol.source.TileWMS({
                        url: 'http://example.com/tiles',
                        params: {LAYERS: 'forest:trees'}
                    })
                });
                WfsUtil.getFullFilterAndApplyIt(
                    layer, spatialFilter, [], []
                );
                expect(ajaxStub.firstCall.args[0].url)
                    .to.be('http://example.com/tiles');
            });
            it('ignores other layers', function() {
                var layer = new ol.layer.Vector({
                    source: new ol.source.Vector()
                });
                WfsUtil.getFullFilterAndApplyIt(
                    layer, spatialFilter, [], []
                );
                expect(ajaxStub.called).to.be(false);
            });
        });

        describe('Handlers', function() {
            it('log the result', function() {
                var infoStub = sinon.stub(Ext.log, 'info');
                var warnStub = sinon.stub(Ext.log, 'warn');
                WfsUtil.genericSuccessHandler();
                WfsUtil.genericFailureHandler();
                infoStub.restore();
                warnStub.restore();
                expect(infoStub.calledOnce).to.be(true);
                expect(warnStub.calledOnce).to.be(true);
            });

            it('#handleWfsExecuteException shows the exception', function() {
                var unmarshalStub = sinon.stub(
                    BasiGX.util.Jsonix.unmarshaller, 'unmarshalString'
                ).returns({value: {exception: [{
                    exceptionCode: 'InvalidParameterValue',
                    exceptionText: ['Unknown type']
                }]}});
                var errorStub = sinon.stub(BasiGX.util.MsgBox, 'error');
                var oldTexts = {
                    errorMsgTitle: WfsUtil.errorMsgTitle,
                    wfsExecuteExceptionText: WfsUtil.wfsExecuteExceptionText
                };
                WfsUtil.errorMsgTitle = 'Error';
                WfsUtil.wfsExecuteExceptionText = 'Failed: {0}';
                WfsUtil.handleWfsExecuteException('<xml/>');
                unmarshalStub.restore();
                errorStub.restore();
                Ext.apply(WfsUtil, oldTexts);
                expect(errorStub.firstCall.args[0])
                    .to.be('Failed: Unknown type');
                expect(errorStub.firstCall.args[1].title)
                    .to.be('Error: InvalidParameterValue');
            });
        });
    });
});
