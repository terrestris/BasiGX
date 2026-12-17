Ext.Loader.syncRequire(['BasiGX.util.Filter', 'BasiGX.util.Jsonix']);

describe('BasiGX.util.Filter', function() {
    var util;

    /**
     * Serializes the passed filter object with Jsonix.
     *
     * @param {Object} filter The filter object.
     * @return {String} The XML.
     */
    function marshal(filter) {
        return BasiGX.util.Jsonix.marshaller.marshalString(filter);
    }

    beforeEach(function() {
        util = BasiGX.util.Filter;
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Filter).to.not.be(undefined);
        });
    });

    describe('#filterContentToWholeSimpleFilter', function() {
        it('wraps the content in an ogc:Filter element', function() {
            var content = {foo: 'bar'};
            var got = util.filterContentToWholeSimpleFilter(content);
            expect(got.value).to.be(content);
            expect(got.name.localPart).to.be('Filter');
            expect(got.name.namespaceURI).to.be('http://www.opengis.net/ogc');
        });
    });

    describe('#filterValuesToSimpleFilter', function() {
        var values = {
            attribute: 'height',
            filterValue: '42',
            minBoundary: 1,
            maxBoundary: 5
        };

        /**
         * Creates and serializes a filter for the given operator.
         *
         * @param {String} operator The comparison operator.
         * @return {String} The XML of the filter.
         */
        function xmlFor(operator) {
            return marshal(util.filterValuesToSimpleFilter(
                Ext.apply({operator: operator}, values)
            ));
        }

        it('creates binary comparisons', function() {
            Ext.each([
                'PropertyIsEqualTo',
                'PropertyIsNotEqualTo',
                'PropertyIsLessThan',
                'PropertyIsLessThanOrEqualTo',
                'PropertyIsGreaterThan',
                'PropertyIsGreaterThanOrEqualTo'
            ], function(op) {
                var xml = xmlFor(op);
                expect(xml).to.contain('<ogc:' + op + '>');
                expect(xml).to.contain(
                    '<ogc:PropertyName>height</ogc:PropertyName>'
                );
                expect(xml).to.contain('<ogc:Literal>42</ogc:Literal>');
            });
        });
        it('creates between filters', function() {
            var xml = xmlFor('PropertyIsBetween');
            expect(xml).to.contain('<ogc:PropertyIsBetween>');
            expect(xml).to.contain(
                '<ogc:LowerBoundary><ogc:Literal>1</ogc:Literal>'
            );
            expect(xml).to.contain(
                '<ogc:UpperBoundary><ogc:Literal>5</ogc:Literal>'
            );
        });
        it('creates like filters', function() {
            var xml = xmlFor('PropertyIsLike');
            expect(xml).to.contain('<ogc:PropertyIsLike');
            expect(xml).to.contain('wildCard="*"');
            expect(xml).to.contain('<ogc:Literal>42</ogc:Literal>');
        });
        it('keeps the default for unknown operators', function() {
            var filter = util.filterValuesToSimpleFilter(
                Ext.apply({operator: 'Foo'}, values)
            );
            expect(filter.value.comparisonOps.value.TYPE_NAME)
                .to.be('Filter_1_0_0.BinaryComparisonOpType');
        });
    });

    describe('#filterValuesToLogicalFilter', function() {
        it('combines simple filters', function() {
            var filter = util.filterValuesToLogicalFilter([{
                operator: 'PropertyIsEqualTo',
                attribute: 'a',
                filterValue: '1'
            }, {
                operator: 'PropertyIsLike',
                attribute: 'b',
                filterValue: 'x*'
            }], 'Or');
            var ops = filter.value.logicOps.value.ops;
            expect(filter.value.logicOps.name.localPart).to.be('Or');
            expect(ops).to.have.length(2);
            expect(ops[0].name.localPart).to.be('PropertyIsEqualTo');
            expect(ops[1].name.localPart).to.be('PropertyIsLike');
            var xml = marshal(filter);
            expect(xml).to.contain('<ogc:Or>');
            expect(xml).to.contain('<ogc:Literal>x*</ogc:Literal>');
        });
    });

    describe('#filterGeometryToIntersectionFilter', function() {
        it('creates a polygon filter', function() {
            var coords = [0, 0, 0, 1, 1, 1, 0, 0];
            var filter = util.filterGeometryToIntersectionFilter(
                coords, 'EPSG:3857', 'the_geom', 'Polygon', 'Intersects'
            );
            var spatialOps = filter.value.spatialOps;
            expect(spatialOps.name.localPart).to.be('Intersects');
            expect(spatialOps.value.propertyName.content).to.eql(['the_geom']);
            var geom = spatialOps.value.geometry.value;
            expect(geom.srsName).to.be('EPSG:3857');
            expect(geom.exterior.value.ring.value.posList.value)
                .to.be(coords);
        });
        it('creates a line string filter', function() {
            var coords = [0, 0, 1, 1];
            var filter = util.filterGeometryToIntersectionFilter(
                coords, 'EPSG:4326', 'geom', 'LineString', 'Within'
            );
            var geom = filter.value.spatialOps.value.geometry;
            expect(geom.name.localPart).to.be('LineString');
            expect(geom.value.TYPE_NAME).to.be('GML_3_1_1.LineStringType');
            expect(geom.value.posList.value).to.be(coords);
        });
        it('keeps a bare geometry for other types', function() {
            var filter = util.filterGeometryToIntersectionFilter(
                [1, 2], 'EPSG:4326', 'geom', 'Point', 'Intersects'
            );
            var geomValue = filter.value.spatialOps.value.geometry.value;
            expect(geomValue.TYPE_NAME).to.be('GML_3_1_1.PointType');
            expect(geomValue.posList).to.be(undefined);
        });
    });
});
