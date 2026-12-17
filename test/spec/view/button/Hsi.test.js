Ext.Loader.syncRequire([
    'BasiGX.view.button.Hsi',
    'BasiGX.plugin.HoverClick'
]);

describe('BasiGX.view.button.Hsi', function() {
    describe('Basics', function() {
        var testObjs;
        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects();
        });
        afterEach(function() {
            TestUtil.teardownTestObjects(testObjs);
        });

        it('is defined', function() {
            expect(BasiGX.view.button.Hsi).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var btn = Ext.create('BasiGX.view.button.Hsi');
            expect(btn).to.be.a(BasiGX.view.button.Hsi);
            // teardown
            btn.destroy();
        });
    });

    describe('Behaviour', function() {
        var mapComponent;
        var hoverClick;
        var otherPlugin;
        var mapStub;
        var btn;

        beforeEach(function() {
            hoverClick = Object.create(BasiGX.plugin.HoverClick.prototype);
            hoverClick.setClickActive = sinon.spy();
            otherPlugin = {setClickActive: sinon.spy()};
            mapComponent = {
                setPointerRest: sinon.spy(),
                getPlugins: function() {
                    return [otherPlugin, hoverClick];
                }
            };
            mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(mapComponent);
        });

        afterEach(function() {
            if (btn) {
                btn.destroy();
                btn = null;
            }
            mapStub.restore();
        });

        it('activates pointerrest and clicks on creation', function() {
            btn = Ext.create('BasiGX.view.button.Hsi', {
                mapPanelXType: 'my-map'
            });
            expect(btn.pressed).to.be(true);
            expect(mapStub.calledWith('my-map')).to.be(true);
            expect(mapComponent.setPointerRest.calledWith(true)).to.be(true);
            expect(hoverClick.setClickActive.calledWith(true)).to.be(true);
            expect(otherPlugin.setClickActive.called).to.be(false);
        });

        it('toggles the status in its handler', function() {
            btn = Ext.create('BasiGX.view.button.Hsi');
            btn.handler();
            expect(btn.buttonPressed).to.be(false);
            expect(btn.pressed).to.be(false);
            expect(mapComponent.setPointerRest.lastCall.args[0]).to.be(false);
            expect(hoverClick.setClickActive.lastCall.args[0]).to.be(false);
            btn.handler();
            expect(btn.pressed).to.be(true);
            expect(mapComponent.setPointerRest.lastCall.args[0]).to.be(true);
            expect(hoverClick.setClickActive.lastCall.args[0]).to.be(true);
        });
    });
});
