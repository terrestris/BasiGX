Ext.Loader.syncRequire(['BasiGX.util.MsgBox']);

describe('BasiGX.util.MsgBox', function() {
    var util;
    var oldDelay;
    var createdMsg;

    beforeEach(function() {
        // the Ext.Msg singleton is only created when an application starts
        createdMsg = !Ext.Msg;
        if (createdMsg) {
            Ext.Msg = Ext.MessageBox = Ext.create('Ext.window.MessageBox');
        }
        util = BasiGX.util.MsgBox;
        oldDelay = util.toFrontDelayMS;
        // bring the box to front synchronously in most tests
        util.toFrontDelayMS = 0;
    });

    afterEach(function() {
        util.toFrontDelayMS = oldDelay;
        Ext.Msg.hide();
        if (createdMsg) {
            Ext.Msg.destroy();
            delete Ext.Msg;
            delete Ext.MessageBox;
        }
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.MsgBox).to.not.be(undefined);
        });
        it('provides shortcuts on the BasiGX namespace', function() {
            // existing members like BasiGX.error are not overwritten
            expect(BasiGX.info).to.be(util.info);
            expect(BasiGX.warn).to.be(util.warn);
            expect(BasiGX.prompt).to.be(util.prompt);
            expect(BasiGX.confirm).to.be(util.confirm);
        });
    });

    describe('Message types', function() {
        // names of the Ext.Msg constants, Ext.Msg does not exist at load time
        var expectations = {
            info: {title: 'Info', icon: 'INFO', buttons: 'OK'},
            warn: {title: 'Warn', icon: 'WARNING', buttons: 'OK'},
            error: {title: 'Error', icon: 'ERROR', buttons: 'OK'},
            prompt: {title: 'Question', icon: 'QUESTION', buttons: 'OKCANCEL'},
            confirm: {title: 'Question', icon: 'QUESTION', buttons: 'YESNO'}
        };

        Ext.Object.each(expectations, function(method, expected) {
            it('#' + method + ' shows a message box', function() {
                var showSpy = sinon.spy(Ext.Msg, 'show');
                util[method]('Hello');
                var cfg = showSpy.firstCall.args[0];
                showSpy.restore();
                expect(cfg.msg).to.be('Hello');
                expect(cfg.title).to.be(expected.title);
                expect(cfg.icon).to.be(Ext.Msg[expected.icon]);
                expect(cfg.buttons).to.be(Ext.Msg[expected.buttons]);
                expect(Ext.Msg.isVisible()).to.be(true);
            });
        });

        it('#prompt shows an input field', function() {
            util.prompt('Name?');
            expect(Ext.Msg.textField.isVisible()).to.be(true);
        });

        it('lets the user configuration win', function() {
            var showSpy = sinon.spy(Ext.Msg, 'show');
            util.info('Hello', {title: 'Custom', width: 123});
            var cfg = showSpy.firstCall.args[0];
            showSpy.restore();
            expect(cfg.title).to.be('Custom');
            expect(cfg.width).to.be(123);
            expect(cfg.msg).to.be('Hello');
        });
    });

    describe('#bringToFront', function() {
        it('calls toFront immediately without delay', function() {
            var box = {toFront: sinon.spy()};
            util.bringToFront(box);
            expect(box.toFront.calledOnce).to.be(true);
        });
        it('calls toFront after the configured delay', function(done) {
            util.toFrontDelayMS = 5;
            var box = {
                toFront: function() {
                    done();
                }
            };
            util.bringToFront(box);
        });
    });
});
