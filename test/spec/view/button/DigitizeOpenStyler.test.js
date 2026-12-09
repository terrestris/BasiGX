Ext.Loader.syncRequire(['BasiGX.view.button.DigitizeOpenStyler']);

describe('BasiGX.view.button.DigitizeOpenStyler', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.DigitizeOpenStyler).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.button.DigitizeOpenStyler');
            expect(inst).to.be.a(BasiGX.view.button.DigitizeOpenStyler);
            // teardown
            inst.destroy();
        });
    });

    describe('toggling', function() {
        var btn;
        var layer;
        var backendUrls;

        beforeEach(function() {
            layer = new ol.layer.Vector({source: new ol.source.Vector()});
            backendUrls = {pictureList: {url: 'list'}};
            btn = Ext.create('BasiGX.view.button.DigitizeOpenStyler', {
                redliningVectorLayer: layer,
                backendUrls: backendUrls
            });
        });

        afterEach(function() {
            if (btn.stylerWindow) {
                btn.stylerWindow.destroy();
            }
            btn.destroy();
        });

        it('creates and shows a styler window when pressed', function() {
            expect(btn.stylerWindow).to.not.be.ok();
            btn.toggle(true);
            var win = btn.stylerWindow;
            expect(win).to.be.an(Ext.window.Window);
            expect(win.isVisible()).to.be(true);
            expect(win.getTitle()).to.be('Styler');
            var styler = win.down('basigx-container-redlinestyler');
            expect(styler.redliningVectorLayer).to.be(layer);
            expect(styler.getBackendUrls().pictureList)
                .to.eql(backendUrls.pictureList);
        });

        it('hides the window when unpressed and reuses it', function() {
            btn.toggle(true);
            var win = btn.stylerWindow;
            btn.toggle(false);
            expect(win.isVisible()).to.be(false);
            btn.toggle(true);
            expect(btn.stylerWindow).to.be(win);
            expect(win.isVisible()).to.be(true);
        });

        it('unpresses and fires featurechanged on close', function() {
            var spy = sinon.spy();
            btn.on('featurechanged', spy);
            btn.toggle(true);
            btn.stylerWindow.close();
            expect(spy.calledOnce).to.be(true);
            expect(btn.pressed).to.be(false);
            expect(btn.stylerWindow.isVisible()).to.be(false);
        });
    });
});
