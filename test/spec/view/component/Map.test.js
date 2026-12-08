Ext.Loader.syncRequire(['BasiGX.view.component.Map']);

describe('BasiGX.view.component.Map', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.component.Map).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var map = new ol.Map();
            var inst = Ext.create('BasiGX.view.component.Map', {map: map});
            expect(inst).to.be.a(BasiGX.view.component.Map);
            inst.destroy();
        });
    });

    describe('Loading of the application context', function() {
        var requestStub;
        var setupStub;
        var errorStub;
        var parser;
        var origAutocreate;
        var origRouting;
        var origPostprocess;
        var inst;

        beforeEach(function() {
            parser = BasiGX.util.ConfigParser;
            origAutocreate = parser.autocreateLegends;
            origRouting = parser.activeRouting;
            origPostprocess = parser.postprocessMap;
            requestStub = sinon.stub(Ext.Ajax, 'request');
            setupStub = sinon.stub(parser, 'setupMap').callsFake(function() {
                return new ol.Map({});
            });
            errorStub = sinon.stub(Ext.log, 'error');
        });
        afterEach(function() {
            if (inst) {
                inst.destroy();
                inst = null;
            }
            requestStub.restore();
            setupStub.restore();
            errorStub.restore();
            parser.autocreateLegends = origAutocreate;
            parser.activeRouting = origRouting;
            parser.postprocessMap = origPostprocess;
        });

        it('parses a JSON string response', function() {
            requestStub.callsFake(function(opts) {
                opts.success({responseText: '{"data": {"merge": {}}}'});
            });
            inst = Ext.create('BasiGX.view.component.Map', {
                appContextPath: 'my/context.json',
                autocreateLegends: true,
                activeRouting: true
            });
            expect(requestStub.firstCall.args[0].url).to.be(
                'my/context.json'
            );
            expect(requestStub.firstCall.args[0].async).to.be(false);
            expect(inst.appContext).to.eql({data: {merge: {}}});
            expect(setupStub.calledWith(inst.appContext)).to.be(true);
            expect(inst.getMap()).to.be(setupStub.firstCall.returnValue);
            expect(parser.autocreateLegends).to.be(true);
            expect(parser.activeRouting).to.be(true);
        });
        it('accepts an object response', function() {
            var ctx = {data: {merge: {startZoom: 3}}};
            requestStub.callsFake(function(opts) {
                opts.success({responseText: ctx});
            });
            inst = Ext.create('BasiGX.view.component.Map', {});
            expect(requestStub.firstCall.args[0].url).to.be(
                'resources/appContext.json'
            );
            expect(inst.appContext).to.be(ctx);
        });
        it('logs an error for unparseable responses', function() {
            requestStub.callsFake(function(opts) {
                opts.success({responseText: 42});
            });
            inst = Ext.create('BasiGX.view.component.Map', {});
            expect(errorStub.calledOnce).to.be(true);
            expect(inst.appContext).to.be(null);
        });
        it('uses the fallback context on failure', function() {
            requestStub.callsFake(function(opts) {
                opts.failure({status: 404});
            });
            inst = Ext.create('BasiGX.view.component.Map', {});
            expect(errorStub.calledOnce).to.be(true);
            expect(inst.appContext).to.be(inst.fallbackAppContext);
            expect(setupStub.calledWith(inst.fallbackAppContext)).to.be(true);
        });
        it('calls postprocessMap if defined', function() {
            parser.postprocessMap = sinon.spy();
            var map = new ol.Map({});
            inst = Ext.create('BasiGX.view.component.Map', {map: map});
            expect(requestStub.called).to.be(false);
            expect(parser.postprocessMap.calledOnce).to.be(true);
        });
        it('adds an attribution control', function() {
            var map = new ol.Map({controls: []});
            inst = Ext.create('BasiGX.view.component.Map', {map: map});
            var controls = map.getControls().getArray();
            expect(controls).to.have.length(1);
            expect(controls[0]).to.be.an(ol.control.Attribution);
        });
    });
});
