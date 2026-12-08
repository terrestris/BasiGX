Ext.Loader.syncRequire(['BasiGX.view.window.FileUploadWindow']);

describe('BasiGX.view.window.FileUploadWindow', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.window.FileUploadWindow).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.window.FileUploadWindow');
            expect(inst).to.be.a(BasiGX.view.window.FileUploadWindow);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var win;
        var importSpy;
        var cancelSpy;

        /**
         * Creates the window.
         *
         * @param {Object} cfg Additional config.
         */
        function createWin(cfg) {
            importSpy = sinon.spy();
            cancelSpy = sinon.spy();
            win = Ext.create('BasiGX.view.window.FileUploadWindow', Ext.apply({
                importHandler: importSpy,
                cancelHandler: cancelSpy
            }, cfg));
        }

        /**
         * Returns the buttons of the window.
         *
         * @return {Ext.button.Button[]} The ok and cancel button.
         */
        function getButtons() {
            return win.query('toolbar button');
        }

        afterEach(function() {
            if (win && !win.destroyed) {
                win.destroy();
            }
            win = null;
        });

        it('is shown automatically', function() {
            createWin();
            expect(win.isVisible()).to.be(true);
            expect(win.down('filefield')).to.be.ok();
        });

        it('does nothing without a file', function() {
            createWin();
            var okBtn = getButtons()[0];
            okBtn.handler.call(okBtn);
            expect(importSpy.called).to.be(false);
            expect(win.destroyed).to.not.be(true);
        });

        it('passes the file content to the import handler', function(done) {
            createWin({
                importHandler: function(content) {
                    expect(content).to.be('some content');
                    window.setTimeout(function() {
                        expect(win.destroyed).to.be(true);
                        done();
                    }, 0);
                }
            });
            var file = new window.Blob(['some content']);
            sinon.stub(win.down('form'), 'isValid').returns(true);
            sinon.stub(win.el.dom, 'querySelector').returns({files: [file]});
            var okBtn = getButtons()[0];
            okBtn.handler.call(okBtn);
        });

        it('calls the cancel handler and closes', function() {
            createWin();
            var cancelBtn = getButtons()[1];
            cancelBtn.handler.call(cancelBtn);
            expect(cancelSpy.callCount).to.be(1);
            expect(importSpy.called).to.be(false);
            expect(win.destroyed).to.be(true);
        });

        it('can hide the fakepath of the selected file', function() {
            createWin({hideFakepath: true});
            var field = win.down('filefield');
            field.fireEvent('change', field, 'C:\\fakepath\\data.csv');
            var input = field.el.dom.querySelector('input');
            expect(input.value).to.be('data.csv');
        });

        it('keeps the path by default', function() {
            createWin();
            var field = win.down('filefield');
            var input = field.el.dom.querySelector('input');
            input.value = 'C:\\fakepath\\data.csv';
            field.fireEvent('change', field, 'C:\\fakepath\\data.csv');
            expect(input.value).to.be('C:\\fakepath\\data.csv');
        });
    });
});
