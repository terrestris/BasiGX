Ext.Loader.syncRequire(['BasiGX.util.Animate']);

describe('BasiGX.util.Animate', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Animate).to.not.be(undefined);
        });
    });
    describe('Usage of static Methods', function() {
        var btnDiv;
        var testObjs;
        beforeEach(function() {
            btnDiv = TestUtil.setupTestDiv();
            testObjs = TestUtil.setupTestObjects();
        });
        afterEach(function() {
            TestUtil.teardownTestDiv(btnDiv);
            TestUtil.teardownTestObjects(testObjs);
        });

        it('does not throw on shake method call', function() {
            var component = Ext.create('Ext.button.Button', {renderTo: btnDiv});
            expect(BasiGX.util.Animate.shake).withArgs(component, 100, 100).
                to.not.throwException();
        });
        it('does not throw on flashFeature method call', function() {
            var feat = new ol.Feature({geometry: new ol.geom.Point([10, 10])});
            expect(BasiGX.util.Animate.flashFeature).withArgs(feat, 100).
                to.not.throwException();
        });
        it('returns listenerkey on flashFeature method call', function() {
            var feat = new ol.Feature({geometry: new ol.geom.Point([10, 10])});
            var retVal = BasiGX.util.Animate.flashFeature(feat, 100);
            expect(retVal).not.to.be(undefined);
        });
    });

    describe('Coordinate helpers', function() {
        var animate;

        beforeEach(function() {
            animate = BasiGX.util.Animate;
        });

        describe('#extractPoints', function() {
            it('returns all vertices as points', function() {
                var points = animate.extractPoints(
                    [[[0, 0], [1, 0], [1, 1], [0, 0]]]
                );
                expect(points).to.have.length(4);
                expect(points[1]).to.be.an(ol.geom.Point);
                expect(points[1].getCoordinates()).to.eql([1, 0]);
            });
            it('handles a single coordinate', function() {
                var points = animate.extractPoints([3, 4]);
                expect(points).to.have.length(1);
                expect(points[0].getCoordinates()).to.eql([3, 4]);
            });
            it('ignores non-array input', function() {
                expect(animate.extractPoints('foo')).to.eql([]);
            });
        });

        describe('#extractLines', function() {
            it('returns the segments of a polygon', function() {
                var lines = animate.extractLines(
                    [[[0, 0], [1, 0], [1, 1], [0, 0]]]
                );
                expect(lines).to.have.length(3);
                expect(lines[0]).to.be.an(ol.geom.LineString);
                expect(lines[0].getCoordinates()).to.eql([[0, 0], [1, 0]]);
                expect(lines[2].getCoordinates()).to.eql([[1, 1], [0, 0]]);
            });
        });
    });

    describe('Animations', function() {
        var animate;
        var testObjs;
        var layer;
        var onSpy;
        var vectorContext;
        var gradient;
        var vectorContextStub;
        var mapComponentStub;

        /**
         * Returns the postrender listener the animation registered.
         *
         * @return {Function} The listener.
         */
        function registeredListener() {
            return onSpy.lastCall.args[1];
        }

        /**
         * Creates a fake postrender event for the given elapsed time.
         *
         * @param {Number} elapsed Milliseconds since the animation started.
         * @return {Object} The event.
         */
        function eventAt(elapsed) {
            return {
                frameState: {time: new Date().getTime() + elapsed},
                context: {
                    createRadialGradient: function() {
                        return gradient;
                    }
                }
            };
        }

        beforeEach(function() {
            animate = BasiGX.util.Animate;
            testObjs = TestUtil.setupTestObjects();
            // other specs may leave map components behind, use ours
            mapComponentStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            layer = new ol.layer.Vector({source: new ol.source.Vector()});
            onSpy = sinon.spy(layer, 'on');
            vectorContext = {
                setStyle: sinon.spy(),
                drawGeometry: sinon.spy()
            };
            gradient = {addColorStop: sinon.spy()};
            vectorContextStub = sinon.stub(ol.render, 'getVectorContext')
                .returns(vectorContext);
        });

        afterEach(function() {
            vectorContextStub.restore();
            mapComponentStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        describe('#doAnimation / #endAnimation', function() {
            it('marks the feature and registers the listener', function() {
                var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                var fn = function() {};
                var key = animate.doAnimation(feature, layer, fn);
                expect(feature.get('__animating')).to.be(true);
                expect(onSpy.calledWith('postrender', fn)).to.be(true);
                animate.endAnimation(feature, layer, key);
                expect(feature.get('__animating')).to.be(undefined);
            });
            it('does not start twice for the same feature', function() {
                var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                animate.doAnimation(feature, layer, function() {});
                var second = animate.doAnimation(feature, layer, function() {});
                expect(second).to.be(undefined);
                expect(onSpy.calledOnce).to.be(true);
            });
            it('uses a hidden animation layer without layer', function() {
                var layerUtil = BasiGX.util.Layer;
                var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                var key = animate.doAnimation(feature, null, function() {});
                var animationLayer = layerUtil.getLayerByName(
                    layerUtil.NAME_ANIMATION_LAYER
                );
                expect(animationLayer).to.be.ok();
                expect(animationLayer.get(
                    layerUtil.KEY_DISPLAY_IN_LAYERSWITCHER
                )).to.be(false);
                var source = animationLayer.getSource();
                expect(source.hasFeature(feature)).to.be(true);
                animate.endAnimation(feature, null, key);
                expect(source.hasFeature(feature)).to.be(false);
            });
        });

        describe('#flashFeature', function() {
            it('draws a growing circle for points', function() {
                var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                animate.flashFeature(feature, 1000, layer);
                var evt = eventAt(100);
                registeredListener()(evt);
                var style = vectorContext.setStyle.firstCall.args[0];
                expect(style.getImage()).to.be.an(ol.style.Circle);
                expect(vectorContext.drawGeometry.calledOnce).to.be(true);
                expect(evt.frameState.animate).to.be(true);
            });
            it('draws strokes for lines and polygons', function() {
                var line = new ol.Feature(
                    new ol.geom.LineString([[0, 0], [1, 1]])
                );
                var polygon = new ol.Feature(new ol.geom.Polygon(
                    [[[0, 0], [1, 0], [1, 1], [0, 0]]]
                ));
                animate.flashFeature(line, 1000, layer);
                registeredListener()(eventAt(500));
                animate.flashFeature(polygon, 1000, layer);
                registeredListener()(eventAt(500));
                var lineStyle = vectorContext.setStyle.firstCall.args[0];
                var polyStyle = vectorContext.setStyle.secondCall.args[0];
                expect(lineStyle.getStroke()).to.be.an(ol.style.Stroke);
                expect(polyStyle.getStroke()).to.be.an(ol.style.Stroke);
            });
            it('ends after the duration', function() {
                var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                animate.flashFeature(feature, 100, layer);
                var evt = eventAt(500);
                registeredListener()(evt);
                expect(evt.frameState.animate).to.be(undefined);
                expect(feature.get('__animating')).to.be(undefined);
            });
        });

        describe('#materialFill', function() {
            var clickEvt = {pixel: [10, 10]};

            it('fills points, lines and polygons with a gradient', function() {
                var point = new ol.Feature(new ol.geom.Point([0, 0]));
                var line = new ol.Feature(
                    new ol.geom.LineString([[0, 0], [100, 100]])
                );
                var polygon = new ol.Feature(new ol.geom.Polygon(
                    [[[0, 0], [100, 0], [100, 100], [0, 0]]]
                ));
                animate.materialFill(point, 1000, clickEvt, layer);
                registeredListener()(eventAt(100));
                animate.materialFill(line, 1000, clickEvt, layer);
                registeredListener()(eventAt(100));
                animate.materialFill(polygon, 1000, clickEvt, layer);
                registeredListener()(eventAt(800));
                var styles = vectorContext.setStyle.args;
                expect(styles[0][0].getImage().getFill().getColor())
                    .to.be(gradient);
                expect(styles[1][0].getStroke().getColor()).to.be(gradient);
                expect(styles[2][0].getFill().getColor()).to.be(gradient);
                // half opaque first, fading out in the second half
                expect(gradient.addColorStop.args[0][1])
                    .to.contain(',0.5)');
                expect(gradient.addColorStop.args[4][1])
                    .to.not.contain(',0.5)');
            });
            it('ends after the duration', function() {
                var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                animate.materialFill(feature, 100, clickEvt, layer);
                var evt = eventAt(500);
                registeredListener()(evt);
                expect(evt.frameState.animate).to.be(undefined);
                expect(feature.get('__animating')).to.be(undefined);
            });
        });

        describe('#followVertices', function() {
            var polygon;

            beforeEach(function() {
                polygon = new ol.Feature(new ol.geom.Polygon(
                    [[[0, 0], [100, 0], [100, 100], [0, 0]]]
                ));
            });

            it('flashes points and simple lines instead', function() {
                var flashSpy = sinon.spy(animate, 'flashFeature');
                var point = new ol.Feature(new ol.geom.Point([0, 0]));
                var got = animate.followVertices(point, 100, false, layer);
                var line = new ol.Feature(
                    new ol.geom.LineString([[0, 0], [1, 1]])
                );
                animate.followVertices(line, 100, false, layer);
                flashSpy.restore();
                expect(got).to.be(undefined);
                expect(flashSpy.calledTwice).to.be(true);
            });
            it('draws the vertices one after another', function() {
                animate.followVertices(polygon, 800, false, layer);
                var listener = registeredListener();
                listener(eventAt(0));
                expect(vectorContext.drawGeometry.callCount).to.be(1);
                listener(eventAt(300));
                var style = vectorContext.setStyle.lastCall.args[0];
                expect(style.getImage()).to.be.an(ol.style.Circle);
                expect(vectorContext.drawGeometry.lastCall.args[0])
                    .to.be.an(ol.geom.Point);
            });
            it('draws the segments one after another', function() {
                animate.followVertices(polygon, 600, true, layer);
                var listener = registeredListener();
                listener(eventAt(150));
                var style = vectorContext.setStyle.lastCall.args[0];
                expect(style.getStroke()).to.be.an(ol.style.Stroke);
                expect(vectorContext.drawGeometry.lastCall.args[0])
                    .to.be.an(ol.geom.LineString);
            });
            it('draws everything and ends after the duration', function() {
                animate.followVertices(polygon, 100, true, layer);
                var evt = eventAt(500);
                registeredListener()(evt);
                // the 3 segments are drawn twice once all of them were shown
                expect(vectorContext.drawGeometry.callCount).to.be(6);
                expect(evt.frameState.animate).to.be(undefined);
                expect(polygon.get('__animating')).to.be(undefined);
            });
            it('draws all vertices after the duration', function() {
                animate.followVertices(polygon, 100, false, layer);
                registeredListener()(eventAt(500));
                // 4 vertices, drawn twice
                expect(vectorContext.drawGeometry.callCount).to.be(8);
            });
        });

        describe('#moveFeature', function() {
            it('moves the feature and calls doneFn at the end', function() {
                testObjs.map.getView().setResolution(1);
                var geom = new ol.geom.Point([0, 0]);
                var feature = new ol.Feature(geom);
                var style = new ol.style.Style();
                var styleFn = sinon.stub().returns(style);
                var doneFn = sinon.spy();
                animate.moveFeature(feature, 1000, 60, styleFn, layer, doneFn);
                expect(styleFn.calledOnce).to.be(true);
                var listener = registeredListener();
                var evt = eventAt(10);
                listener(evt);
                expect(geom.getCoordinates()[0]).to.be.greaterThan(0);
                expect(vectorContext.setStyle.calledWith(style)).to.be(true);
                expect(evt.frameState.animate).to.be(true);
                expect(doneFn.called).to.be(false);
                listener(eventAt(2000));
                expect(doneFn.calledWith(feature)).to.be(true);
                expect(feature.get('__animating')).to.be(undefined);
            });
            it('accepts an array of styles', function() {
                var feature = new ol.Feature(new ol.geom.Point([0, 0]));
                var styles = [new ol.style.Style(), new ol.style.Style()];
                animate.moveFeature(
                    feature, 1000, 10, styles, layer, function() {}
                );
                registeredListener()(eventAt(10));
                expect(vectorContext.setStyle.callCount).to.be(2);
            });
        });
    });
});
