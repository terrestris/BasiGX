Ext.Loader.syncRequire(['BasiGX.view.panel.LayerSetChooser']);

describe('BasiGX.view.panel.LayerSetChooser', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.panel.LayerSetChooser).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.panel.LayerSetChooser');
            expect(inst).to.be.a(BasiGX.view.panel.LayerSetChooser);
            // teardown
            inst.destroy();
        });
    });

    describe('Behaviour', function() {
        var chooser;
        var view;
        beforeEach(function() {
            chooser = Ext.create('BasiGX.view.panel.LayerSetChooser', {
                layerSetData: [
                    {title: 'Stadtkarte', name: 'stadtkarte'},
                    {title: 'Verkehr', name: 'verkehr'},
                    {title: 'Umwelt', name: 'umwelt'}
                ]
            });
            view = chooser.down('basigx-view-layerset');
        });
        afterEach(function() {
            chooser.destroy();
        });

        it('relays the events of the layerset view', function() {
            var rec = view.getStore().getAt(0);
            var events = ['select', 'selectionchange', 'itemclick',
                'itemdblclick'];
            var spies = {};
            Ext.each(events, function(name) {
                spies[name] = sinon.spy();
                chooser.on(name, spies[name]);
            });

            view.fireEvent('select', view, rec, 0);
            view.fireEvent('selectionchange', view, [rec]);
            view.fireEvent('itemclick', view, rec, null, 0, null);
            view.fireEvent('itemdblclick', view, rec, null, 0, null);

            Ext.each(events, function(name) {
                expect(spies[name].calledOnce).to.be(true);
                expect(spies[name].firstCall.args[0]).to.be(view);
            });
            expect(spies.select.firstCall.args[1]).to.be(rec);
            expect(spies.selectionchange.firstCall.args[1]).to.eql([rec]);
        });
        it('filters the layersets by name', function() {
            var store = view.getStore();
            chooser.filterLayerSetsByText(null, 'kehr', '', {scope: chooser});
            expect(store.getCount()).to.be(1);
            expect(store.getAt(0).get('name')).to.be('verkehr');
            chooser.filterLayerSetsByText(null, '', 'kehr', {scope: chooser});
            expect(store.getCount()).to.be(3);
        });
    });
});
