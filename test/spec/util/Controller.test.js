Ext.Loader.syncRequire(['BasiGX.util.Controller']);

describe('BasiGX.util.Controller', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Controller).to.not.be(undefined);
        });
    });

    describe('#borrowViewMethods', function() {
        var ControllerCls;
        var view;
        var controller;

        beforeEach(function() {
            ControllerCls = function() {};
            ControllerCls.prototype.getView = function() {
                return view;
            };
            ControllerCls.prototype.own = function() {
                return 'own';
            };
            view = {
                sum: sinon.spy(function(a, b) {
                    return a + b;
                }),
                own: sinon.spy()
            };
            controller = new ControllerCls();
        });

        it('delegates calls to the method of the view', function() {
            BasiGX.util.Controller.borrowViewMethods(['sum'], ControllerCls);
            controller.sum(1, 2);
            expect(view.sum.calledOnce).to.be(true);
            expect(view.sum.firstCall.thisValue).to.be(view);
            expect(view.sum.firstCall.args).to.eql([1, 2]);
        });
        it('does not overwrite existing controller methods', function() {
            BasiGX.util.Controller.borrowViewMethods(['own'], ControllerCls);
            expect(controller.own()).to.be('own');
            expect(view.own.called).to.be(false);
        });
        it('ignores methods the view does not have', function() {
            BasiGX.util.Controller.borrowViewMethods(['nope'], ControllerCls);
            expect(function() {
                controller.nope();
            }).to.not.throwException();
        });
    });
});
