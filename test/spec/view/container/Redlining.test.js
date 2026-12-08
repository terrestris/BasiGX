Ext.Loader.syncRequire([
    'BasiGX.view.container.Redlining',
    'BasiGX.view.container.RedlineStyler'
]);

describe('BasiGX.view.container.Redlining', function() {
    var testObjs;
    var mapStub;
    var redliningContainer;

    beforeEach(function() {
        testObjs = TestUtil.setupTestObjects();
        mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
            .returns(testObjs.mapComponent);
        redliningContainer = Ext.create('BasiGX.view.container.Redlining');
    });

    afterEach(function() {
        if (redliningContainer && !redliningContainer.destroyed) {
            redliningContainer.destroy();
        }
        mapStub.restore();
        TestUtil.teardownTestObjects(testObjs);
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.container.Redlining).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            expect(redliningContainer).to.be.a(BasiGX.view.container.Redlining);
        });
        it('adds a hidden redlining layer to the map', function() {
            var layer = redliningContainer.redliningVectorLayer;
            expect(testObjs.map.getLayers().getArray()).to.contain(layer);
            expect(layer.get(BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER))
                .to.be(false);
        });
        it('creates all redlining buttons', function() {
            var xtypes = [
                'basigx-button-digitize-point',
                'basigx-button-digitize-line',
                'basigx-button-digitize-polygon',
                'basigx-button-digitize-postit',
                'basigx-button-digitize-copy-object',
                'basigx-button-digitize-move-object',
                'basigx-button-digitize-modify-object',
                'basigx-button-digitize-delete-object',
                'basigx-button-digitize-open-styler'
            ];
            Ext.each(xtypes, function(xtype) {
                expect(redliningContainer.down(xtype)).to.be.ok();
            });
        });
        it('reuses a configured vector layer', function() {
            var layer = new ol.layer.Vector({source: new ol.source.Vector()});
            var other = Ext.create('BasiGX.view.container.Redlining', {
                redliningVectorLayer: layer
            });
            expect(other.redliningVectorLayer).to.be(layer);
            expect(other.redlineFeatures).to.be(null);
            expect(testObjs.map.getLayers().getArray()).to.not.contain(layer);
            other.destroy();
        });
    });

    describe('redlineStyleFunction', function() {
        it('returns the style matching the geometry type', function() {
            var fn = redliningContainer.getRedlineStyleFunction();
            var point = new ol.Feature(new ol.geom.Point([0, 0]));
            var line = new ol.Feature(new ol.geom.LineString([[0, 0], [1, 1]]));
            var polygon = new ol.Feature(new ol.geom.Polygon(
                [[[0, 0], [1, 0], [1, 1], [0, 0]]]));
            expect(fn(point)).to.be(redliningContainer.getRedlinePointStyle());
            expect(fn(line)).to.be(
                redliningContainer.getRedlineLineStringStyle());
            expect(fn(polygon)).to.be(
                redliningContainer.getRedlinePolygonStyle());
        });
        it('returns undefined for non-features', function() {
            var fn = redliningContainer.getRedlineStyleFunction();
            expect(fn({})).to.be(undefined);
        });
    });

    describe('redliningchanged event', function() {
        it('fires when the feature collection changes', function() {
            var spy = sinon.spy();
            redliningContainer.on('redliningchanged', spy);
            var feature = new ol.Feature(new ol.geom.Point([1, 2]));
            redliningContainer.redlineFeatures.set('foo', 'bar');
            expect(spy.calledOnce).to.be(true);
            redliningContainer.redlineFeatures.push(feature);
            var args = spy.lastCall.args;
            expect(args[0]).to.be(redliningContainer);
            expect(args[1].features).to.be.an('array');
            expect(args[2]).to.be(false);
        });
        it('is fired by the move/modify/styler buttons', function() {
            var spy = sinon.spy();
            redliningContainer.on('redliningchanged', spy);
            redliningContainer.down('basigx-button-digitize-move-object')
                .fireEvent('featurechanged');
            redliningContainer.down('basigx-button-digitize-modify-object')
                .fireEvent('featurechanged');
            redliningContainer.down('basigx-button-digitize-open-styler')
                .fireFeatureChanged();
            expect(spy.callCount).to.be(3);
        });
        it('does nothing without a redlining container', function() {
            redliningContainer.destroy();
            var fn = BasiGX.view.container.Redlining.prototype
                .fireRedliningChanged;
            expect(fn).to.not.throwException();
        });
        it('stops listening to the collection on destroy', function() {
            var features = redliningContainer.redlineFeatures;
            var other = Ext.create('BasiGX.view.container.Redlining');
            var spy = sinon.spy();
            other.on('redliningchanged', spy);
            redliningContainer.destroy();
            // `other` is now the first redlining container
            features.set('foo', 'bar');
            expect(spy.called).to.be(false);
            other.redlineFeatures.set('foo', 'bar');
            expect(spy.calledOnce).to.be(true);
            other.destroy();
        });
    });

    describe('state interaction', function() {
        it('getState returns a valid state Object', function() {
            var state = redliningContainer.getState();
            expect(state).to.be.an('object');
            expect(state.pointStyle).to.be.an(ol.style.Style);
            expect(state.pointStyle.getImage()).to.be.an(ol.style.Circle);
            expect(state.lineStyle).to.be.an(ol.style.Style);
            expect(state.lineStyle.getStroke()).to.be.an(ol.style.Stroke);
            expect(state.polygonStyle).to.be.an(ol.style.Style);
            expect(state.polygonStyle.getStroke()).to.be.an(ol.style.Stroke);
            expect(state.polygonStyle.getFill()).to.be.an(ol.style.Fill);
            expect(state.styleFunction).to.be.a('function');
            expect(state.features).to.be.an('array');
        });
        it('getState returns clones of the features', function() {
            var feature = new ol.Feature({geometry: new ol.geom.Point([1, 2]),
                foo: 'bar'});
            redliningContainer.redlineFeatures.push(feature);
            var state = redliningContainer.getState();
            expect(state.features.length).to.be(1);
            expect(state.features[0]).to.not.be(feature);
            expect(state.features[0].get('foo')).to.be('bar');
        });
        it('setState sets the state Object correct', function() {
            var stateBefore = redliningContainer.getState();
            redliningContainer.setState(stateBefore);
            var stateAfter = redliningContainer.getState();
            expect(stateBefore).to.eql(stateAfter);
            var customState = {
                features: [new ol.Feature({foo: 'bar'})],
                pointStyle: new ol.style.Style({image: new ol.style.Circle()}),
                lineStyle: new ol.style.Style({stroke: new ol.style.Stroke()}),
                polygonStyle: new ol.style.Style(
                    {
                        stroke: new ol.style.Stroke(),
                        fill: new ol.style.Fill()
                    }
                ),
                styleFunction: function() {}
            };
            redliningContainer.setState(customState);
            var state = redliningContainer.getState();
            expect(state).to.be.an('object');
            expect(state.pointStyle).to.be(customState.pointStyle);
            expect(state.pointStyle.getImage()).to.be.an(ol.style.Circle);
            expect(state.lineStyle).to.be(customState.lineStyle);
            expect(state.lineStyle.getStroke()).to.be.an(ol.style.Stroke);
            expect(state.polygonStyle).to.be(customState.polygonStyle);
            expect(state.polygonStyle.getStroke()).to.be.an(ol.style.Stroke);
            expect(state.polygonStyle.getFill()).to.be.an(ol.style.Fill);
            expect(state.styleFunction).to.be(customState.styleFunction);
            expect(state.features).to.be.an('array');
            expect(state.features.length).to.eql(customState.features.length);
            expect(state.features[0].get('foo')).to.eql('bar');
        });
        it('setState passes the state on to a redline styler', function() {
            var styler = Ext.create('BasiGX.view.container.RedlineStyler', {
                redliningVectorLayer: redliningContainer.redliningVectorLayer
            });
            var passedState;
            var flagDuringSetState;
            // replace on the instance only, to record the call
            styler.setState = function(s) {
                passedState = s;
                flagDuringSetState = redliningContainer.stateChangeActive;
            };
            var state = {lineStyle: new ol.style.Style({
                stroke: new ol.style.Stroke({color: 'red', width: 3})
            })};
            redliningContainer.setState(state);
            expect(passedState).to.be(state);
            expect(flagDuringSetState).to.be(true);
            expect(redliningContainer.stateChangeActive).to.be(false);
            expect(redliningContainer.getRedlineLineStringStyle())
                .to.be(state.lineStyle);
            styler.destroy();
        });
    });
});
