Ext.Loader.syncRequire(['BasiGX.util.Geometry']);

describe('BasiGX.util.Geometry', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Geometry).to.not.be(undefined);
        });

        it('can test for overlapping point geometries', function() {
            var fmt = new ol.format.GeoJSON();
            var feat = fmt.readFeature({
                'type': 'Feature',
                'geometry': {
                    'type': 'Point',
                    'coordinates': [102.0, 0.5]
                },
                'properties': {
                    'prop0': 'value0'
                }
            });
            var feats = [feat, feat];
            var dupes = BasiGX.util.Geometry.getGeometryDuplicates(feats);
            expect(dupes.length).to.be(1);
        });

        it('can test for overlapping line geometries', function() {
            var fmt = new ol.format.GeoJSON();
            var feat = fmt.readFeature({
                'type': 'Feature',
                'geometry': {
                    'type': 'LineString',
                    'coordinates': [
                        [102.0, 0.0], [103.0, 1.0], [104.0, 0.0], [105.0, 1.0]
                    ]
                },
                'properties': {
                    'prop0': 'value0',
                    'prop1': 0.0
                }
            });
            var feats = [feat, feat];
            var dupes = BasiGX.util.Geometry.getGeometryDuplicates(feats);
            expect(dupes.length).to.be(1);
        });

        it('can test for overlapping polygon geometries', function() {
            var fmt = new ol.format.GeoJSON();
            var feat = fmt.readFeature({
                'type': 'Feature',
                'geometry': {
                    'type': 'Polygon',
                    'coordinates': [
                        [
                            [100.0, 0.0], [101.0, 0.0], [101.0, 1.0],
                            [100.0, 1.0], [100.0, 0.0]
                        ]
                    ]
                },
                'properties': {
                    'prop0': 'value0',
                    'prop1': { 'this': 'that' }
                }
            });
            var feats = [feat, feat];
            var dupes = BasiGX.util.Geometry.getGeometryDuplicates(feats);
            expect(dupes.length).to.be(1);
        });

        it('can test for overlapping multipoint geometries', function() {
            var fmt = new ol.format.GeoJSON();
            var feat = fmt.readFeature({
                'type': 'Feature',
                'geometry': {
                    'type': 'MultiPoint',
                    'coordinates': [
                        [10, 40], [40, 30], [20, 20], [30, 10]
                    ]
                },
                'properties': {
                    'prop0': 'value0'
                }
            });
            var feats = [feat, feat];
            var dupes = BasiGX.util.Geometry.getGeometryDuplicates(feats);
            expect(dupes.length).to.be(1);
        });

        it('can test for overlapping multiline geometries', function() {
            var fmt = new ol.format.GeoJSON();
            var feat = fmt.readFeature({
                'type': 'Feature',
                'geometry': {
                    'type': 'MultiLineString',
                    'coordinates': [
                        [[10, 10], [20, 20], [10, 40]],
                        [[40, 40], [30, 30], [40, 20], [30, 10]]
                    ]
                },
                'properties': {
                    'prop0': 'value0'
                }
            });
            var feats = [feat, feat];
            var dupes = BasiGX.util.Geometry.getGeometryDuplicates(feats);
            expect(dupes.length).to.be(1);
        });

        it('can test for overlapping multipolygon geometries', function() {
            var fmt = new ol.format.GeoJSON();
            var feat = fmt.readFeature({
                'type': 'Feature',
                'geometry': {
                    'type': 'MultiPolygon',
                    'coordinates': [
                        [
                            [[40, 40], [20, 45], [45, 30], [40, 40]]
                        ],
                        [
                            [[20, 35], [10, 30], [10, 10], [30, 5], [45, 20], [20, 35]],
                            [[30, 20], [20, 15], [20, 25], [30, 20]]
                        ]
                    ]
                },
                'properties': {
                    'prop0': 'value0'
                }
            });
            var feats = [feat, feat];
            var dupes = BasiGX.util.Geometry.getGeometryDuplicates(feats);
            expect(dupes.length).to.be(1);
        });

        it('can test for overlapping geometry collection geometries', function() {
            var fmt = new ol.format.GeoJSON();
            var feat = fmt.readFeature({
                'type': 'Feature',
                'geometry': {
                    'type': 'GeometryCollection',
                    'geometries': [
                        {
                            'type': 'Point',
                            'coordinates': [
                                61.34765625,
                                48.63290858589535
                            ]
                        }
                    ]
                },
                'properties': {
                    'prop0': 'value0'
                }
            });
            var feats = [feat, feat];
            var dupes = BasiGX.util.Geometry.getGeometryDuplicates(feats);
            expect(dupes.length).to.be(1);
        });
    });

    describe('#isDuplicate', function() {
        var G;
        beforeEach(function() {
            G = BasiGX.util.Geometry;
        });

        it('rejects geometries of different types', function() {
            expect(G.isDuplicate(
                new ol.geom.Point([0, 0]),
                new ol.geom.LineString([[0, 0], [1, 1]])
            )).to.be(false);
        });
        it('respects the delta', function() {
            var p1 = new ol.geom.Point([0, 0]);
            var p2 = new ol.geom.Point([0.5, 0]);
            expect(G.isDuplicate(p1, p2)).to.be(false);
            expect(G.isDuplicate(p1, p2, 1)).to.be(true);
        });
        it('compares line strings', function() {
            var l1 = new ol.geom.LineString([[0, 0], [1, 1]]);
            var l2 = new ol.geom.LineString([[0, 0], [1, 2]]);
            var l3 = new ol.geom.LineString([[0, 0], [1, 1], [2, 2]]);
            expect(G.isDuplicate(l1, l2)).to.be(false);
            expect(G.isDuplicate(l1, l3)).to.be(false);
        });
        it('compares polygons', function() {
            var ring = [[0, 0], [0, 1], [1, 1], [0, 0]];
            var otherRing = [[0, 0], [0, 2], [1, 1], [0, 0]];
            var p1 = new ol.geom.Polygon([ring]);
            expect(G.isDuplicate(p1, new ol.geom.Polygon([otherRing])))
                .to.be(false);
            expect(G.isDuplicate(p1, new ol.geom.Polygon([ring, ring])))
                .to.be(false);
            expect(G.isDuplicate(
                p1,
                new ol.geom.Polygon([[[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]]])
            )).to.be(false);
        });
        it('compares multi polygons', function() {
            var ring = [[0, 0], [0, 1], [1, 1], [0, 0]];
            var otherRing = [[5, 5], [5, 6], [6, 6], [5, 5]];
            var mp1 = new ol.geom.MultiPolygon([[ring]]);
            var mp2 = new ol.geom.MultiPolygon([[ring], [otherRing]]);
            var mp3 = new ol.geom.MultiPolygon([[otherRing]]);
            expect(G.isDuplicate(mp1, mp2)).to.be(false);
            expect(G.isDuplicate(mp1, mp3)).to.be(false);
        });
        it('compares geometry collections', function() {
            var c1 = new ol.geom.GeometryCollection([
                new ol.geom.Point([0, 0])
            ]);
            var c2 = new ol.geom.GeometryCollection([
                new ol.geom.Point([0, 0]),
                new ol.geom.Point([1, 1])
            ]);
            var c3 = new ol.geom.GeometryCollection([
                new ol.geom.Point([2, 2])
            ]);
            expect(G.isDuplicate(c1, c2)).to.be(false);
            expect(G.isDuplicate(c1, c3)).to.be(false);
        });
        it('finds no duplicates among distinct features', function() {
            var feats = [
                new ol.Feature(new ol.geom.Point([0, 0])),
                new ol.Feature(new ol.geom.Point([1, 1]))
            ];
            expect(G.getGeometryDuplicates(feats)).to.eql([]);
        });
    });

    describe('#equals', function() {
        it('compares simple geometries via WKT', function() {
            var G = BasiGX.util.Geometry;
            expect(G.equals(
                new ol.geom.Point([1, 2]), new ol.geom.Point([1, 2])
            )).to.be(true);
            expect(G.equals(
                new ol.geom.Point([1, 2]), new ol.geom.Point([1, 3])
            )).to.be(false);
        });
        it('warns for non simple geometries', function() {
            var warnStub = sinon.stub(Ext.log, 'warn');
            var col = new ol.geom.GeometryCollection([]);
            expect(BasiGX.util.Geometry.equals(col, col)).to.be(undefined);
            expect(warnStub.calledOnce).to.be(true);
            warnStub.restore();
        });
    });
});
