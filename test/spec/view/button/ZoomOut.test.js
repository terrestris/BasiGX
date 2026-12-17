Ext.Loader.syncRequire(['BasiGX.view.button.ZoomOut']);

describe('BasiGX.view.button.ZoomOut', function() {

    var btn;
    var testObjs;
    var map;

    beforeEach(function() {
        testObjs = TestUtil.setupTestObjects({
            mapOpts: {
                view: new ol.View({
                    resolutions: [800, 400, 200, 100, 50],
                    resolution: 100
                })
            }
        });
        map = testObjs.map;
        btn = Ext.create('BasiGX.view.button.ZoomOut', {
            olMap: map,
            toggleGroup: 'tg'
        });
    });

    afterEach(function() {
        if (btn) {
            btn.destroy();
        }
        TestUtil.teardownTestObjects(testObjs);
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.ZoomOut).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            expect(btn).to.be.a(BasiGX.view.button.ZoomOut);
            // teardown
            btn.destroy();
        });
        it('has some default configs', function() {
            expect(btn.enableZoomOutWithBox).to.not.be(undefined);
            expect(btn.animate).to.not.be(undefined);
            expect(btn.dragZoomOutInteraction).to.not.be(undefined);
            expect(btn.animationDuration).to.not.be(undefined);
            expect(btn.enableZoomOutWithBox).to.be(false);
            expect(btn.animate).to.be(true);
            expect(btn.dragZoomOutInteraction).to.be(null);
            expect(typeof btn.animationDuration).to.be('number');
        });
    });

    describe('Handler', function() {
        it('adds ol DragZoom interaction on toggle', function() {
            var intCount = btn.olMap.getInteractions().getArray().length;
            // zoom out with box is not enabled -> no interaction added
            btn.toggle();
            expect(btn.olMap.getInteractions().getArray().length).to.be(intCount);
            btn.enableZoomOutWithBox = true;
            btn.toggle();
            expect(btn.olMap.getInteractions().getArray().length).to.be(intCount + 1);
        });
        it('doesn\'t do anything on click if configured as toggle button', function() {
            var got = btn.click();
            expect(got).to.be(undefined);
        });
        it('calls zoomOut method on click if configured as simple button', function() {
            var btn2 = Ext.create('BasiGX.view.button.ZoomOut', {
                olMap: map
            });
            var spy = sinon.spy(btn2, 'zoomOut');
            btn2.click();
            expect(spy.called).to.be(true);
            btn2.zoomOut.restore();
            btn2.destroy();
        });
    });

    describe('Static methods', function() {
        describe('zoomOut', function() {
            it('doubles the ol view resolution on call', function() {
                var view = btn.olMap.getView();
                var oldRes = view.getResolution();
                btn.animate = false;
                btn.zoomOut();
                expect(view.getResolution()).to.be(oldRes * 2);
            });
        });
    });

    describe('Map interaction', function() {
        it('zooms out on map click while toggled', function() {
            btn.animate = false;
            btn.toggle(true);
            map.dispatchEvent({type: 'click'});
            expect(map.getView().getResolution()).to.be(200);
            btn.toggle(false);
            map.dispatchEvent({type: 'click'});
            expect(map.getView().getResolution()).to.be(200);
        });

        it('(de)activates the DragZoom interaction', function() {
            btn.enableZoomOutWithBox = true;
            btn.toggle(true);
            var dragZoom = btn.dragZoomOutInteraction;
            expect(dragZoom).to.be.an(ol.interaction.DragZoom);
            expect(dragZoom.getActive()).to.be(true);
            btn.toggle(false);
            expect(dragZoom.getActive()).to.be(false);
            btn.toggle(true);
            expect(btn.dragZoomOutInteraction).to.be(dragZoom);
            expect(dragZoom.getActive()).to.be(true);
        });

        it('does not add a DragZoom if disabled', function() {
            btn.enableZoomOutWithBox = false;
            var count = map.getInteractions().getLength();
            btn.toggle(true);
            expect(map.getInteractions().getLength()).to.be(count);
            expect(btn.dragZoomOutInteraction).to.be(null);
        });

        it('animates the zoom by default', function() {
            var view = map.getView();
            var animateStub = sinon.stub(view, 'animate');
            btn.zoomOut();
            expect(animateStub.calledOnce).to.be(true);
            expect(animateStub.firstCall.args[0]).to.eql({
                resolution: 200,
                duration: btn.animationDuration
            });
            animateStub.restore();
        });

        it('zooms out on tap if configured as simple button', function() {
            var btn2 = Ext.create('BasiGX.view.button.ZoomOut', {
                olMap: map,
                animate: false
            });
            btn2.fireEvent('tap', btn2);
            expect(map.getView().getResolution()).to.be(200);
            btn2.destroy();
        });

        it('ignores taps if configured as toggle button', function() {
            btn.animate = false;
            btn.fireEvent('tap', btn);
            expect(map.getView().getResolution()).to.be(100);
        });

        it('guesses the map on render', function() {
            var div = TestUtil.setupTestDiv();
            var mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            var btn2 = Ext.create('BasiGX.view.button.ZoomOut', {
                renderTo: div
            });
            expect(btn2.olMap).to.be(map);
            btn2.destroy();
            mapStub.restore();
            TestUtil.teardownTestDiv(div);
        });

        it('guesses the map when painted (modern)', function() {
            var mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            var btn2 = Ext.create('BasiGX.view.button.ZoomOut');
            var painted = btn2.events.painted.listeners[0].fn;
            // in modern, the listener is called with the element as scope
            painted.call({component: btn2});
            expect(btn2.olMap).to.be(map);
            btn2.destroy();
            mapStub.restore();
        });
    });
});
