Ext.Loader.syncRequire(['BasiGX.view.grid.FeaturePropertyGrid']);

describe('BasiGX.view.grid.FeaturePropertyGrid', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.grid.FeaturePropertyGrid).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var cfg = {
                olFeature: new ol.Feature()
            };
            var inst = Ext.create('BasiGX.view.grid.FeaturePropertyGrid', cfg);
            expect(inst).to.be.a(BasiGX.view.grid.FeaturePropertyGrid);
            // teardown
            inst.destroy();
        });
    });

    describe('#initComponent', function() {
        it('raises an error if no olFeature is configured', function() {
            var inst;
            expect(function() {
                inst = Ext.create('BasiGX.view.grid.FeaturePropertyGrid');
            }).to.throwException(/No Feature set/);
            if (inst) {
                inst.destroy();
            }
        });

        it('vetoes every edit attempt', function() {
            var inst = Ext.create('BasiGX.view.grid.FeaturePropertyGrid', {
                olFeature: new ol.Feature()
            });
            expect(inst.fireEvent('beforeedit', inst, {})).to.be(false);
            inst.destroy();
        });
    });

    describe('#setUpFeatureValues', function() {
        var testDiv;
        var inst;

        beforeEach(function() {
            testDiv = TestUtil.setupTestDiv();
        });

        afterEach(function() {
            if (inst) {
                inst.destroy();
                inst = null;
            }
            TestUtil.teardownTestDiv();
        });

        it('shows only whitelisted properties, mapped and linked', function() {
            var feat = new ol.Feature({
                name: 'Bonn',
                url: 'https://example.com',
                secret: 'hidden'
            });
            inst = Ext.create('BasiGX.view.grid.FeaturePropertyGrid', {
                olFeature: feat,
                propertyWhiteList: ['name', 'url'],
                propertyMapping: {name: 'Name'},
                renderTo: testDiv
            });
            var source = inst.getSource();
            expect(source.Name).to.be('Bonn');
            expect(source.url).to.contain('<a href=\'https://example.com\'');
            expect(source.secret).to.be(undefined);
            expect(source.name).to.be(undefined);
        });

        it('installs a tooltip renderer on the value column', function() {
            inst = Ext.create('BasiGX.view.grid.FeaturePropertyGrid', {
                olFeature: new ol.Feature({a: 1}),
                propertyWhiteList: ['a'],
                renderTo: testDiv
            });
            var renderer = inst.getColumns()[1].renderer;
            var meta = {};
            expect(renderer('foo', meta)).to.be('foo');
            expect(meta.tdAttr).to.be('data-qtip="foo"');
        });
    });

    describe('#convertToHref', function() {
        var proto = BasiGX.view.grid.FeaturePropertyGrid.prototype;

        it('returns non-string or empty values unchanged', function() {
            expect(proto.convertToHref(null)).to.be(null);
            expect(proto.convertToHref(42)).to.be(42);
            expect(proto.convertToHref('')).to.be('');
        });

        it('wraps values starting with http in a link', function() {
            expect(proto.convertToHref('http://a.de')).to.be(
                '<a href=\'http://a.de\' target=\'_blank\'>http://a.de</a>'
            );
        });

        it('prefixes values starting with www. with http://', function() {
            expect(proto.convertToHref('www.a.de')).to.be(
                '<a href=\'http://www.a.de\' target=\'_blank\'>www.a.de</a>'
            );
        });

        it('returns other strings unchanged', function() {
            expect(proto.convertToHref('plain text')).to.be('plain text');
        });
    });
});
