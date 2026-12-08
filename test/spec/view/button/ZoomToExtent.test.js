Ext.Loader.syncRequire(['BasiGX.view.button.ZoomToExtent']);

describe('BasiGX.view.button.ZoomToExtent', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.ZoomToExtent).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var btn = Ext.create('BasiGX.view.button.ZoomToExtent');
            expect(btn).to.be.a(BasiGX.view.button.ZoomToExtent);
            // teardown
            btn.destroy();
        });
    });

    describe('Behaviour', function() {
        var testObjs;
        var map;
        var view;
        var btn;
        var appCtxStub;
        var animateStub;
        var appContext;

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects({
                mapOpts: {
                    view: new ol.View({
                        center: [0, 0],
                        zoom: 2
                    })
                }
            });
            map = testObjs.map;
            view = map.getView();
            appContext = null;
            appCtxStub = sinon.stub(BasiGX.util.Application, 'getAppContext')
                .callsFake(function() {
                    return appContext;
                });
            animateStub = sinon.stub(view, 'animate');
        });

        afterEach(function() {
            appCtxStub.restore();
            animateStub.restore();
            if (btn) {
                btn.destroy();
                btn = null;
            }
            TestUtil.teardownTestObjects(testObjs);
        });

        it('raises if both zoom and resolution are configured', function() {
            expect(function() {
                Ext.create('BasiGX.view.button.ZoomToExtent', {
                    zoom: 3,
                    resolution: 100
                });
            }).to.throwException(/Both zoom and resolution/);
            // destroy the half-constructed button
            Ext.each(Ext.ComponentQuery.query('basigx-button-zoomtoextent'),
                function(cmp) {
                    if (cmp.getZoom() === 3 && cmp.getResolution() === 100) {
                        cmp.destroy();
                    }
                }
            );
        });

        it('reads start values from the application context', function() {
            appContext = {
                startCenter: [10, 20],
                startRotation: 0.5,
                startZoom: 7
            };
            btn = Ext.create('BasiGX.view.button.ZoomToExtent');
            expect(btn.getCenter()).to.eql([10, 20]);
            expect(btn.getRotation()).to.be(0.5);
            expect(btn.getZoom()).to.be(7);
        });

        it('does not override explicit values', function() {
            appContext = {
                startCenter: [10, 20],
                startZoom: 7
            };
            btn = Ext.create('BasiGX.view.button.ZoomToExtent', {
                center: [1, 2],
                rotation: 0,
                resolution: 50
            });
            expect(btn.getCenter()).to.eql([1, 2]);
            expect(btn.getRotation()).to.be(0);
            expect(btn.getResolution()).to.be(50);
            expect(btn.getZoom()).to.be(null);
        });

        it('defaults the rotation to 0 from the application context',
            function() {
                appContext = {startCenter: [1, 1], startZoom: 3};
                btn = Ext.create('BasiGX.view.button.ZoomToExtent');
                expect(btn.getRotation()).to.be(0);
            }
        );

        it('animates to center and zoom on click', function() {
            btn = Ext.create('BasiGX.view.button.ZoomToExtent', {
                olMap: map,
                center: [100, 200],
                zoom: 5,
                rotation: 1
            });
            btn.handler();
            expect(animateStub.calledOnce).to.be(true);
            expect(animateStub.firstCall.args[0]).to.eql({
                center: [100, 200],
                rotation: 1,
                zoom: 5
            });
        });

        it('animates to center and resolution on click', function() {
            btn = Ext.create('BasiGX.view.button.ZoomToExtent', {
                olMap: map,
                center: [100, 200],
                resolution: 1000,
                rotation: 0
            });
            btn.handler();
            expect(animateStub.firstCall.args[0]).to.eql({
                center: [100, 200],
                rotation: 0,
                resolution: 1000
            });
        });

        it('animates to a configured extent', function() {
            var extent = [0, 0, 2000, 1000];
            btn = Ext.create('BasiGX.view.button.ZoomToExtent', {
                olMap: map,
                extent: extent,
                zoom: 5,
                rotation: 0
            });
            btn.handler();
            var animation = animateStub.firstCall.args[0];
            expect(animation.center).to.eql([1000, 500]);
            expect(animation.zoom).to.be(undefined);
            expect(animation.resolution).to.be(
                view.getResolutionForExtent(extent));
        });

        it('uses the guessed map if none is configured', function() {
            var mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            btn = Ext.create('BasiGX.view.button.ZoomToExtent', {
                center: [5, 5],
                zoom: 4
            });
            btn.handler();
            mapStub.restore();
            expect(animateStub.calledOnce).to.be(true);
            expect(animateStub.firstCall.args[0].center).to.eql([5, 5]);
        });
    });
});
