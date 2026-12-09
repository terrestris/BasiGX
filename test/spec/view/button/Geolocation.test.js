Ext.Loader.syncRequire(['BasiGX.view.button.Geolocation']);

describe('BasiGX.view.button.Geolocation', function() {
    var testObjs;
    var map;
    var mapStub;
    var btn;
    var layerName = 'basigx-geolocation-layer';

    beforeEach(function() {
        testObjs = TestUtil.setupTestObjects();
        map = testObjs.map;
        mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
            .returns(testObjs.mapComponent);
    });

    afterEach(function() {
        if (btn) {
            btn.destroy();
            btn = null;
        }
        mapStub.restore();
        TestUtil.teardownTestObjects(testObjs);
    });

    /**
     * Creates the button and stubs the tracking of its `ol.Geolocation`, so
     * that the browser geolocation API is never really used.
     *
     * @param {Object} cfg The button config.
     * @return {sinon.stub} The stub of `setTracking`.
     */
    function createBtn(cfg) {
        btn = Ext.create('BasiGX.view.button.Geolocation', cfg);
        return sinon.stub(btn.geolocation, 'setTracking');
    }

    /**
     * Returns the layers of the map with the geolocation layer name.
     *
     * @return {ol.layer.Base[]} The geolocation layers.
     */
    function getGeolocationLayers() {
        return Ext.Array.filter(map.getLayers().getArray(), function(l) {
            return l.get('name') === layerName;
        });
    }

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.Geolocation).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            createBtn();
            expect(btn).to.be.a(BasiGX.view.button.Geolocation);
        });
    });

    describe('Layer', function() {
        it('adds a hidden geolocation layer to the map', function() {
            createBtn();
            var layers = getGeolocationLayers();
            expect(layers).to.have.length(1);
            expect(btn.geolocationVectorLayer).to.be(layers[0]);
            expect(layers[0].get(
                BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER)).to.be(false);
            var style = layers[0].getStyle();
            expect(style.getFill().getColor()).to.be(btn.fillColor);
            expect(style.getStroke().getColor()).to.be(btn.strokeColor);
        });

        it('reuses an existing geolocation layer', function() {
            var existing = new ol.layer.Vector({
                name: layerName,
                source: new ol.source.Vector()
            });
            map.addLayer(existing);
            createBtn();
            expect(getGeolocationLayers()).to.eql([existing]);
            expect(btn.geolocationVectorLayer).to.be(existing);
        });

        it('uses the projection of the map', function() {
            createBtn();
            expect(btn.geolocation.getProjection()).to.be(
                map.getView().getProjection());
        });
    });

    describe('Tracking', function() {
        it('starts and stops tracking on toggle', function() {
            var trackingStub = createBtn();
            btn.toggle(true);
            expect(trackingStub.lastCall.args[0]).to.be(true);
            btn.toggle(false);
            expect(trackingStub.lastCall.args[0]).to.be(false);
        });

        it('shows position and accuracy', function() {
            createBtn();
            var source = btn.geolocationVectorLayer.getSource();
            var accuracy = ol.geom.Polygon.fromExtent([0, 0, 10, 10]);
            btn.geolocation.set('position', [5, 5]);
            btn.geolocation.set('accuracyGeometry', accuracy);
            expect(source.getFeatures()).to.have.length(2);
            expect(btn.positionFeature.getGeometry().getCoordinates()).to.eql(
                [5, 5]);
            expect(btn.accuracyFeature.getGeometry()).to.be(accuracy);

            // updates reuse the existing features
            var posFeat = btn.positionFeature;
            btn.geolocation.set('position', [6, 7]);
            expect(btn.positionFeature).to.be(posFeat);
            expect(posFeat.getGeometry().getCoordinates()).to.eql([6, 7]);
            expect(source.getFeatures()).to.have.length(2);
        });

        it('does not show the accuracy if disabled', function() {
            createBtn({showAccuracy: false});
            btn.geolocation.set('accuracyGeometry',
                ol.geom.Polygon.fromExtent([0, 0, 1, 1]));
            expect(btn.accuracyFeature).to.be(null);
            expect(btn.geolocationVectorLayer.getSource().getFeatures())
                .to.have.length(0);
        });

        it('removes features when the position is lost', function() {
            createBtn();
            btn.geolocation.set('position', [5, 5]);
            btn.geolocation.set('accuracyGeometry',
                ol.geom.Polygon.fromExtent([0, 0, 1, 1]));
            btn.geolocation.set('position', undefined);
            btn.geolocation.set('accuracyGeometry', null);
            expect(btn.positionFeature).to.be(null);
            expect(btn.accuracyFeature).to.be(null);
            expect(btn.geolocationVectorLayer.getSource().getFeatures())
                .to.have.length(0);
        });

        it('removes features when untoggled', function() {
            createBtn();
            btn.toggle(true);
            btn.geolocation.set('position', [5, 5]);
            btn.geolocation.set('accuracyGeometry',
                ol.geom.Polygon.fromExtent([0, 0, 1, 1]));
            btn.toggle(false);
            expect(btn.positionFeature).to.be(null);
            expect(btn.accuracyFeature).to.be(null);
            expect(btn.geolocationVectorLayer.getSource().getFeatures())
                .to.have.length(0);
        });

        it('ignores clearing if nothing is shown', function() {
            createBtn();
            expect(function() {
                btn.updatePositionFeature(null);
                btn.updateAccuracyFeature(null);
            }).to.not.throwException();
        });
    });
});
