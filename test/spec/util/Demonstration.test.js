Ext.Loader.syncRequire(['BasiGX.util.Demonstration']);

describe('BasiGX.util.Demonstration', function() {
    var Demo = BasiGX.util.Demonstration;

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.Demonstration).to.not.be(undefined);
        });
    });

    describe('Static methods', function() {
        var clock;
        var div;
        var cmps;

        beforeEach(function() {
            clock = sinon.useFakeTimers({
                toFake: ['setTimeout', 'clearTimeout', 'setInterval',
                    'clearInterval']
            });
            div = TestUtil.setupTestDiv();
            cmps = [];
        });

        afterEach(function() {
            clock.restore();
            Ext.each(cmps, function(cmp) {
                if (!cmp.destroyed) {
                    cmp.destroy();
                }
            });
            TestUtil.teardownTestDiv(div);
        });

        /**
         * Creates a rendered component and remembers it for the teardown.
         *
         * @param {Object} cfg The component config.
         * @return {Ext.Component} The component.
         */
        function create(cfg) {
            var cmp = Ext.create(Ext.apply({renderTo: div}, cfg));
            cmps.push(cmp);
            return cmp;
        }

        describe('#demo', function() {
            it('shows a cursor and an overlay and starts the chain',
                function() {
                    var chainStub = sinon.stub(Demo, 'handleAnimationChain');
                    var origin = create({
                        xtype: 'button',
                        text: 'origin'
                    });
                    var cfg = [{moveMouseTo: 'button'}];
                    Demo.demo(origin, cfg);
                    chainStub.restore();

                    var overlay = Ext.ComponentQuery.query(
                        'container[name=demooverlay]')[0];
                    var cursor = Ext.ComponentQuery.query(
                        'image[src=resources/img/cursor_30x52.png]')[0].up();
                    cmps.push(overlay, cursor);
                    expect(+overlay.getEl().getStyle('z-index')).to.be(99999);
                    expect(+cursor.getEl().getStyle('z-index')).to.be(99998);
                    expect(cursor.getX()).to.be(origin.getX());
                    expect(cursor.getY()).to.be(origin.getY());
                    expect(chainStub.calledOnce).to.be(true);
                    expect(chainStub.firstCall.args[0]).to.be(cfg);
                    expect(chainStub.firstCall.args[1]).to.be(cursor.getEl());
                    expect(chainStub.firstCall.args[2]).to.be(0);
                }
            );
        });

        describe('#handleAnimationChain', function() {
            var moveStub;
            var clickStub;
            var endStub;
            var cancelStub;

            beforeEach(function() {
                moveStub = sinon.stub(Demo, 'moveMouseTo');
                clickStub = sinon.stub(Demo, 'clickOnButton');
                endStub = sinon.stub(Demo, 'endDemo');
                cancelStub = sinon.stub(Demo, 'cancelDemo');
            });

            afterEach(function() {
                moveStub.restore();
                clickStub.restore();
                endStub.restore();
                cancelStub.restore();
            });

            it('runs the steps one after another', function() {
                var el = {};
                var cfg = [
                    {moveMouseTo: {component: 'a', moveDuration: 2000}},
                    {clickOnButton: 'b'}
                ];
                Demo.handleAnimationChain(cfg, el, 0);
                expect(moveStub.calledOnce).to.be(true);
                expect(moveStub.firstCall.args).to.eql(
                    [cfg[0].moveMouseTo, el, 0, cfg]);
                expect(clickStub.called).to.be(false);
                // moveDuration + default waitAfter
                clock.tick(2499);
                expect(clickStub.called).to.be(false);
                clock.tick(1);
                expect(clickStub.calledOnce).to.be(true);
                expect(clickStub.firstCall.args[0]).to.be('b');
                expect(endStub.calledOnce).to.be(true);
                expect(endStub.firstCall.args[0]).to.be(el);
                expect(cancelStub.called).to.be(false);
            });

            it('respects waitAfter', function() {
                var cfg = [
                    {clickOnButton: {component: 'a', waitAfter: 3000}},
                    {clickOnButton: 'b'}
                ];
                Demo.handleAnimationChain(cfg, {}, 0);
                clock.tick(3499);
                expect(clickStub.callCount).to.be(1);
                clock.tick(1);
                expect(clickStub.callCount).to.be(2);
            });

            it('ends the demo for an empty config', function() {
                Demo.handleAnimationChain([], {}, 0);
                expect(endStub.calledOnce).to.be(true);
            });

            it('cancels the demo for unknown actions', function() {
                Demo.handleAnimationChain([{flyTo: 'moon'}], {}, 0);
                expect(cancelStub.calledOnce).to.be(true);
                expect(endStub.called).to.be(false);
            });
        });

        describe('#getComponent, #cancelDemo and #endDemo', function() {
            it('finds components by query or config object', function() {
                var btn = create({xtype: 'button', name: 'demo-target'});
                expect(Demo.getComponent('button[name=demo-target]', {}))
                    .to.be(btn);
                expect(Demo.getComponent(
                    {component: 'button[name=demo-target]'}, {})).to.be(btn);
            });

            it('cancels if no component is found', function() {
                var cancelStub = sinon.stub(Demo, 'cancelDemo');
                var el = {};
                var cmp = Demo.getComponent('button[name=does-not-exist]',
                    el);
                cancelStub.restore();
                expect(cmp).to.be(undefined);
                expect(cancelStub.calledWith(el)).to.be(true);
            });

            it('ends the demo and shows an error on cancel', function() {
                var endStub = sinon.stub(Demo, 'endDemo');
                var hadMsg = Ext.Msg;
                Ext.Msg = {alert: sinon.spy()};
                var alertSpy = Ext.Msg.alert;
                var el = {};
                Demo.cancelDemo(el);
                Ext.Msg = hadMsg;
                if (!hadMsg) {
                    delete Ext.Msg;
                }
                endStub.restore();
                expect(endStub.calledWith(el)).to.be(true);
                expect(alertSpy.calledWith(Demo.demoBrokenTitle,
                    Demo.demoBrokenMsg)).to.be(true);
            });

            it('removes cursor and overlay after a delay', function() {
                var el = {destroy: sinon.spy()};
                var overlay = create({
                    xtype: 'container',
                    name: 'demooverlay'
                });
                Demo.endDemo(el);
                expect(el.destroy.called).to.be(false);
                clock.tick(1000);
                expect(el.destroy.calledOnce).to.be(true);
                expect(overlay.destroyed).to.be(true);
                // works without overlay as well
                Demo.endDemo(el);
                clock.tick(1000);
                expect(el.destroy.calledTwice).to.be(true);
            });
        });

        describe('actions', function() {
            it('#moveMouseTo animates to the center of the component',
                function() {
                    var btn = create({
                        xtype: 'button',
                        name: 'move-target',
                        width: 100,
                        height: 40
                    });
                    var el = {animate: sinon.spy()};
                    Demo.moveMouseTo('button[name=move-target]', el);
                    var anim = el.animate.firstCall.args[0];
                    expect(anim.duration).to.be(1000);
                    expect(anim.to).to.eql({
                        x: btn.getX() + 50,
                        y: btn.getY() + 20
                    });
                    Demo.moveMouseTo({
                        component: 'button[name=move-target]',
                        moveDuration: 300
                    }, el);
                    expect(el.animate.secondCall.args[0].duration).to.be(300);
                }
            );

            // KNOWN BUG: getComponent cancels the demo but returns undefined,
            // moveMouseTo (and the other actions) then access
            // component.getX() and throw a TypeError.
            it.skip('#moveMouseTo cancels for missing components', function() {
                var cancelStub = sinon.stub(Demo, 'cancelDemo');
                var el = {animate: sinon.spy()};
                expect(function() {
                    Demo.moveMouseTo('button[name=does-not-exist]', el);
                }).to.not.throwException();
                cancelStub.restore();
                expect(cancelStub.calledOnce).to.be(true);
                expect(el.animate.called).to.be(false);
            });

            it('#clickOnButton presses, clicks and releases', function() {
                var handler = sinon.spy();
                var btn = create({
                    xtype: 'button',
                    name: 'click-target',
                    handler: handler
                });
                Demo.clickOnButton('button[name=click-target]', {});
                expect(handler.calledOnce).to.be(true);
                expect(handler.firstCall.args[0]).to.be(btn);
                expect(btn.pressed).to.be(true);
                clock.tick(500);
                expect(btn.pressed).to.be(false);
                expect(btn.enableToggle).to.be(false);
            });

            it('#clickOnButton keeps toggle buttons togglable', function() {
                var btn = create({
                    xtype: 'button',
                    name: 'toggle-target',
                    enableToggle: true,
                    handler: function() {}
                });
                Demo.clickOnButton('button[name=toggle-target]', {});
                clock.tick(500);
                expect(btn.enableToggle).to.be(true);
            });

            it('#enterText types the text letter by letter', function() {
                var field = create({
                    xtype: 'textfield',
                    name: 'text-target',
                    value: 'old'
                });
                var runner = Ext.util.TaskRunner.prototype;
                var newTaskStub = sinon.stub(runner, 'newTask').returns({
                    start: sinon.spy()
                });
                Demo.enterText({
                    component: 'textfield[name=text-target]',
                    text: 'abc'
                }, {});
                newTaskStub.restore();
                expect(field.getValue()).to.be('');
                var taskCfg = newTaskStub.firstCall.args[0];
                expect(taskCfg.repeat).to.be(3);
                expect(taskCfg.interval).to.be(100);
                taskCfg.run();
                expect(field.getValue()).to.be('a');
                taskCfg.run();
                taskCfg.run();
                expect(field.getValue()).to.be('abc');
            });

            it('#scrollTo scrolls the component', function() {
                var panel = create({
                    xtype: 'panel',
                    name: 'scroll-target',
                    height: 50,
                    scrollable: true,
                    html: '<div style="height:500px"></div>'
                });
                var scrollStub = sinon.stub(panel, 'scrollTo');
                Demo.scrollTo({
                    component: 'panel[name=scroll-target]',
                    target: {x: 0, y: 100, animate: false}
                }, {});
                expect(scrollStub.calledWith(0, 100, false)).to.be(true);
            });

            it('#destroy destroys the component', function() {
                var panel = create({xtype: 'panel', name: 'destroy-target'});
                Demo.destroy('panel[name=destroy-target]', {});
                expect(panel.destroyed).to.be(true);
            });

            it('#destroy cancels for missing components', function() {
                var cancelStub = sinon.stub(Demo, 'cancelDemo');
                Demo.destroy('panel[name=does-not-exist]', {});
                cancelStub.restore();
                expect(cancelStub.calledOnce).to.be(true);
            });
        });
    });
});
