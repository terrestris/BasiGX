Ext.Loader.syncRequire(['BasiGX.util.Download']);

describe('BasiGX.util.Download', function() {
    var util;
    var map;
    var layer;
    var clickStub;

    beforeEach(function() {
        util = BasiGX.util.Download;
        map = new ol.Map({
            view: new ol.View({center: [0, 0], zoom: 1})
        });
        var feature = new ol.Feature({
            geometry: new ol.geom.Point(ol.proj.fromLonLat([7, 50])),
            name: 'Bonn'
        });
        layer = new ol.layer.Vector({
            name: 'cities',
            source: new ol.source.Vector({features: [feature]})
        });
        // never trigger a real download in the browser
        clickStub = sinon.stub(window.HTMLAnchorElement.prototype, 'click');
    });

    afterEach(function() {
        clickStub.restore();
        map.dispose();
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Download).to.not.be(undefined);
        });
    });

    describe('#layerToGeoJson', function() {
        it('writes the features in EPSG:4326', function() {
            var json = util.layerToGeoJson(layer, map);
            expect(json.type).to.be('FeatureCollection');
            expect(json.features).to.have.length(1);
            var coords = json.features[0].geometry.coordinates;
            expect(coords[0]).to.be.within(6.9999, 7.0001);
            expect(coords[1]).to.be.within(49.9999, 50.0001);
            expect(json.features[0].properties.name).to.be('Bonn');
        });
    });

    describe('#downloadLayer', function() {
        it('downloads GeoJSON as base64 data url', function() {
            util.downloadLayer(layer, map, 'json');
            expect(clickStub.calledOnce).to.be(true);
            var anchor = clickStub.firstCall.thisValue;
            expect(anchor.download).to.be('cities.json');
            var prefix = 'data:application/json;base64,';
            expect(anchor.href.indexOf(prefix)).to.be(0);
            var decoded = JSON.parse(atob(anchor.href.substr(prefix.length)));
            expect(decoded.features[0].properties.name).to.be('Bonn');
            // the temporary link is removed again
            expect(anchor.parentNode).to.be(null);
        });

        describe('as zipped shapefile', function() {
            var hadShpwrite;
            var oldShpwrite;

            beforeEach(function() {
                hadShpwrite = 'shpwrite' in window;
                oldShpwrite = window.shpwrite;
                window.shpwrite = {
                    zip: sinon.stub().returns(window.Promise.resolve(
                        new Blob(['zip-content'])
                    ))
                };
            });

            afterEach(function() {
                if (hadShpwrite) {
                    window.shpwrite = oldShpwrite;
                } else {
                    delete window.shpwrite;
                }
            });

            it('#geoJsonToShpBytes names the files by geometry type',
                function() {
                    util.geoJsonToShpBytes({}, 'cities');
                    var opts = window.shpwrite.zip.firstCall.args[1];
                    expect(opts.types).to.eql({
                        polygon: 'cities_polygons',
                        line: 'cities_lines',
                        point: 'cities_points'
                    });
                }
            );

            it('downloads the zip once it is created', function(done) {
                clickStub.callsFake(function() {
                    try {
                        expect(this.download).to.be('cities.zip');
                        expect(this.href.indexOf('data:')).to.be(0);
                        done();
                    } catch (e) {
                        done(e);
                    }
                });
                util.downloadLayer(layer, map, 'zip');
            });
        });
    });
});
