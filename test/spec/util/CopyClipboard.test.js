Ext.Loader.syncRequire(['BasiGX.util.CopyClipboard']);

describe('BasiGX.util.CopyClipboard', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.CopyClipboard).to.not.be(undefined);
        });
    });

    describe('Static properties', function() {
        describe('#copyToClipboardSupported', function() {
            it('is defined', function() {
                expect(BasiGX.util.CopyClipboard
                    .copyToClipboardSupported).to.not.be(undefined);
            });

            it('returns a bool', function() {
                expect(BasiGX.util.CopyClipboard
                    .copyToClipboardSupported).to.be.a('boolean');
            });
        });
    });

    describe('Static methods', function() {
        describe('#copyTextToClipboard', function() {
            it('is defined', function() {
                expect(BasiGX.util.CopyClipboard
                    .copyTextToClipboard).to.not.be(undefined);
            });

            var execStub;
            var success;
            var failure;
            var scope;
            var copiedValue;

            beforeEach(function() {
                success = sinon.spy();
                failure = sinon.spy();
                scope = {};
                copiedValue = null;
                TestUtil.disableLogging();
            });

            afterEach(function() {
                if (execStub) {
                    execStub.restore();
                    execStub = null;
                }
                TestUtil.enableLogging();
            });

            /**
             * Stubs document.execCommand with the given behaviour and
             * remembers the selected input value.
             *
             * @param {Function} behaviour Returns the result of the command.
             */
            function stubExecCommand(behaviour) {
                execStub = sinon.stub(document, 'execCommand').callsFake(
                    function() {
                        copiedValue = document.getElementById(
                            'hidden-copy-paste-textarea'
                        ).value;
                        return behaviour();
                    }
                );
            }

            it('calls the success callback in the given scope', function() {
                stubExecCommand(function() {
                    return true;
                });
                BasiGX.util.CopyClipboard.copyTextToClipboard(
                    'some text', success, failure, scope
                );
                expect(execStub.calledWith('copy')).to.be(true);
                expect(copiedValue).to.be('some text');
                expect(success.calledOnce).to.be(true);
                expect(success.firstCall.thisValue).to.be(scope);
                expect(failure.called).to.be(false);
            });
            it('calls the failure callback if copying fails', function() {
                stubExecCommand(function() {
                    return false;
                });
                BasiGX.util.CopyClipboard.copyTextToClipboard(
                    'x', success, failure, scope
                );
                expect(failure.calledOnce).to.be(true);
                expect(failure.firstCall.thisValue).to.be(scope);
                expect(success.called).to.be(false);
            });
            it('calls the failure callback if copying throws', function() {
                stubExecCommand(function() {
                    throw new Error('not allowed');
                });
                BasiGX.util.CopyClipboard.copyTextToClipboard(
                    'x', success, failure, scope
                );
                expect(failure.calledOnce).to.be(true);
                expect(success.called).to.be(false);
            });
            it('removes the hidden input again', function() {
                stubExecCommand(function() {
                    return true;
                });
                BasiGX.util.CopyClipboard.copyTextToClipboard('x');
                expect(document.getElementById('hidden-copy-paste-textarea'))
                    .to.be(null);
            });
            it('warns if copying is not supported', function() {
                var util = BasiGX.util.CopyClipboard;
                var oldSupported = util.copyToClipboardSupported;
                var warnStub = sinon.stub(Ext.Logger, 'warn');
                stubExecCommand(function() {
                    return false;
                });
                util.copyToClipboardSupported = false;
                util.copyTextToClipboard('x', success, failure);
                util.copyToClipboardSupported = oldSupported;
                warnStub.restore();
                expect(warnStub.calledOnce).to.be(true);
                expect(failure.calledOnce).to.be(true);
            });
        });
    });
});
