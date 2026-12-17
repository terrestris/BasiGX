Ext.Loader.syncRequire(['BasiGX.util.MouseCoordinates']);

describe('BasiGX.util.MouseCoordinates', function() {
    var util;
    var testObjs;
    var i18nKeys = [
        'mousePositionLabel', 'dspNorth', 'dspEast', 'dspSouth', 'dspWest'
    ];
    var oldI18n;
    var oldDecimalSeparator;

    /**
     * Creates the test map with the given projection.
     *
     * @param {String} projection The projection code of the view.
     */
    function setupMap(projection) {
        testObjs = TestUtil.setupTestObjects({
            mapOpts: {
                view: new ol.View({
                    center: [0, 0],
                    zoom: 2,
                    projection: projection
                })
            }
        });
    }

    beforeEach(function() {
        util = BasiGX.util.MouseCoordinates;
        oldI18n = {};
        Ext.each(i18nKeys, function(key) {
            oldI18n[key] = util[key];
        });
        oldDecimalSeparator = Ext.util.Format.decimalSeparator;
        Ext.apply(util, {
            mousePositionLabel: 'Position',
            dspNorth: 'N',
            dspEast: 'E',
            dspSouth: 'S',
            dspWest: 'W'
        });
        Ext.util.Format.decimalSeparator = '.';
    });

    afterEach(function() {
        Ext.apply(util, oldI18n);
        Ext.util.Format.decimalSeparator = oldDecimalSeparator;
        if (testObjs) {
            TestUtil.teardownTestObjects(testObjs);
            testObjs = null;
        }
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.MouseCoordinates).to.not.be(undefined);
        });
    });

    describe('#mouseCoordinateRenderer with metric units', function() {
        beforeEach(function() {
            setupMap('EPSG:3857');
        });

        it('renders rounded meters with projection', function() {
            var got = util.mouseCoordinateRenderer([1234.56, -42.4]);
            expect(got).to.be('Position (EPSG:3857):<br/>1235 / -42 (m)');
        });
        it('can hide the projection name', function() {
            var got = util.mouseCoordinateRenderer([1234.56, -42.4], true);
            expect(got).to.be('1235 / -42 (m)');
        });
    });

    describe('#mouseCoordinateRenderer with degrees', function() {
        beforeEach(function() {
            setupMap('EPSG:4326');
        });

        it('renders decimal degrees and HDMS', function() {
            var got = util.mouseCoordinateRenderer([7.1, 50.7]);
            expect(got).to.contain('Position (EPSG:4326): 7.100 / 50.700');
            expect(got).to.contain('(50° 42′ N 7° 06′ E)');
        });
        it('can hide the projection name', function() {
            var got = util.mouseCoordinateRenderer([7.1, 50.7], true);
            expect(got.indexOf('7.100 / 50.700<br/>(')).to.be(0);
        });
        it('translates the compass directions', function() {
            Ext.apply(util, {
                dspNorth: 'Nord',
                dspEast: 'Ost',
                dspSouth: 'Süd',
                dspWest: 'West'
            });
            var northEast = util.mouseCoordinateRenderer([7.1, 50.7], true);
            expect(northEast).to.contain('Nord');
            expect(northEast).to.contain('Ost');
            var southWest = util.mouseCoordinateRenderer([-7.1, -50.7], true);
            expect(southWest).to.contain('Süd');
            expect(southWest).to.contain('West');
        });
        it('uses the configured decimal separator', function() {
            Ext.util.Format.decimalSeparator = ',';
            var got = util.mouseCoordinateRenderer([7.1, 50.7], true);
            expect(got.indexOf('7,100 / 50,700')).to.be(0);
        });
    });
});
