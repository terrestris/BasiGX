Ext.Loader.syncRequire(['BasiGX.view.button.Permalink']);

describe('BasiGX.view.button.Permalink', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.Permalink).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var btn = Ext.create('BasiGX.view.button.Permalink');
            expect(btn).to.be.a(BasiGX.view.button.Permalink);
            // teardown
            btn.destroy();
        });
    });

    describe('Handler', function() {
        var testObjs;
        var mapStub;
        var shakeStub;
        var btn;

        /**
         * Returns the open permalink windows.
         *
         * @return {Array<Ext.window.Window>} The windows.
         */
        function permalinkWindows() {
            return Ext.ComponentQuery.query('window[name=permalink-window]');
        }

        beforeEach(function() {
            testObjs = TestUtil.setupTestObjects();
            mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns(testObjs.mapComponent);
            shakeStub = sinon.stub(BasiGX.util.Animate, 'shake');
            btn = Ext.create('BasiGX.view.button.Permalink');
        });

        afterEach(function() {
            Ext.each(permalinkWindows(), function(win) {
                win.destroy();
            });
            btn.destroy();
            shakeStub.restore();
            mapStub.restore();
            TestUtil.teardownTestObjects(testObjs);
        });

        it('opens a window with the permalink form', function() {
            btn.getHandler().call(btn);
            var wins = permalinkWindows();
            expect(wins.length).to.be(1);
            expect(wins[0].getTitle()).to.be('Link zur Anwendung');
            expect(wins[0].down('basigx-form-permalink')).to.be.ok();
            expect(shakeStub.called).to.be(false);
        });

        it('shakes an already open window instead of opening another',
            function() {
                btn.getHandler().call(btn);
                btn.getHandler().call(btn);
                var wins = permalinkWindows();
                expect(wins.length).to.be(1);
                expect(shakeStub.calledOnce).to.be(true);
                expect(shakeStub.firstCall.args[0]).to.be(wins[0]);
            }
        );
    });
});
