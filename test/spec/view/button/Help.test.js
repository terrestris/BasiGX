Ext.Loader.syncRequire(['BasiGX.view.button.Help']);

describe('BasiGX.view.button.Help', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.Help).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var btn = Ext.create('BasiGX.view.button.Help');
            expect(btn).to.be.a(BasiGX.view.button.Help);
            // teardown
            btn.destroy();
        });
    });

    describe('Usage', function() {
        var setContextHelpStub;
        var btn;

        beforeEach(function() {
            // do not really start the context sensitive help
            setContextHelpStub = sinon.stub(
                BasiGX.ux.ContextSensitiveHelp.prototype, 'setContextHelp'
            );
            btn = Ext.create('BasiGX.view.button.Help', {
                additonalHelpKeys: ['map', 'legend']
            });
        });

        afterEach(function() {
            btn.destroy();
            setContextHelpStub.restore();
        });

        it('starts the context sensitive help with its settings', function() {
            btn.setHelpUrl('/docs/help.html');
            btn.getHandler().call(btn, btn);
            expect(setContextHelpStub.calledOnce).to.be(true);
            var help = setContextHelpStub.firstCall.thisValue;
            expect(help).to.be.a(BasiGX.ux.ContextSensitiveHelp);
            expect(help.helpUrl).to.be('/docs/help.html');
            expect(help.getHelpFromComponent).to.be(false);
            expect(setContextHelpStub.firstCall.args[0])
                .to.eql(['map', 'legend']);
        });

        it('uses the default help url', function() {
            expect(btn.helpUrl).to.be('../help/index.html');
        });
    });
});
