Ext.Loader.syncRequire(['BasiGX.view.button.CSW']);

describe('BasiGX.view.button.CSW', function() {
    var WIN_SELECTOR = 'window[name=csw-window]';

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.CSW).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var btn = Ext.create('BasiGX.view.button.CSW');
            expect(btn).to.be.a(BasiGX.view.button.CSW);
            btn.destroy();
        });

        it('can be rendered', function() {
            var btn = Ext.create('BasiGX.view.button.CSW', {
                renderTo: Ext.getBody()
            });
            expect(btn.rendered).to.be(true);
            btn.destroy();
        });
    });

    describe('Behaviour', function() {
        var btn;
        var shakeStub;

        beforeEach(function() {
            shakeStub = sinon.stub(BasiGX.util.Animate, 'shake');
            btn = Ext.create('BasiGX.view.button.CSW', {
                renderTo: Ext.getBody()
            });
        });

        afterEach(function() {
            Ext.each(Ext.ComponentQuery.query(WIN_SELECTOR), function(w) {
                w.destroy();
            });
            btn.destroy();
            shakeStub.restore();
        });

        it('opens a window with the CSW form', function() {
            btn.click();
            var wins = Ext.ComponentQuery.query(WIN_SELECTOR);
            expect(wins.length).to.be(1);
            expect(btn._win).to.be(wins[0]);
            expect(wins[0].isVisible()).to.be(true);
            expect(wins[0].getTitle()).to.be(
                btn.getViewModel().get('windowTitle')
            );
            expect(wins[0].query('basigx-form-csw').length)
                .to.be(1);
        });

        it('shakes the existing window on further clicks', function() {
            btn.click();
            btn.click();
            expect(Ext.ComponentQuery.query(WIN_SELECTOR).length).to.be(1);
            expect(shakeStub.callCount).to.be(1);
            expect(shakeStub.firstCall.args[0]).to.be(btn._win);
        });

        it('forgets the window once it is closed', function() {
            btn.click();
            btn._win.close();
            expect(btn._win).to.be(null);
            expect(Ext.ComponentQuery.query(WIN_SELECTOR).length).to.be(0);
            btn.click();
            expect(btn._win).to.be.ok();
            expect(shakeStub.called).to.be(false);
        });

        it('applies a configured windowConfig', function() {
            btn.destroy();
            btn = Ext.create('BasiGX.view.button.CSW', {
                renderTo: Ext.getBody(),
                windowConfig: {title: 'Custom', width: 321}
            });
            btn.click();
            expect(btn._win.getTitle()).to.be('Custom');
            expect(btn._win.getWidth()).to.be(321);
        });
    });
});
