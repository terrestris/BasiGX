Ext.Loader.syncRequire(['BasiGX.view.panel.LegendTree']);

describe('BasiGX.view.panel.LegendTree', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.panel.LegendTree).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            var inst = Ext.create('BasiGX.view.panel.LegendTree');
            expect(inst).to.be.a(BasiGX.view.panel.LegendTree);
            // teardown
            inst.destroy();
        });
    });

    describe('Row colors', function() {
        var tree;
        var createdSheets;

        /**
         * Creates a fake tree record.
         *
         * @param {Object} data The data returned by `getData`.
         * @param {Object} opts Further properties of the record.
         * @return {Object} The fake record.
         */
        function fakeRecord(data, opts) {
            return Ext.apply({
                getData: function() {
                    return data;
                },
                isLeaf: function() {
                    return true;
                },
                childNodes: []
            }, opts);
        }

        beforeEach(function() {
            tree = Ext.create('BasiGX.view.panel.LegendTree');
            createdSheets = [];
        });
        afterEach(function() {
            tree.destroy();
            Ext.each(createdSheets, function(id) {
                Ext.util.CSS.removeStyleSheet(id);
            });
        });

        describe('#getColorFromRow', function() {
            it('reads the color via a getter of the data', function() {
                var rec = fakeRecord({
                    get: function(key) {
                        return key === 'treeColor' ? 'red' : null;
                    }
                });
                expect(tree.getColorFromRow(rec)).to.be('red');
            });
            it('reads the color from the data object', function() {
                var rec = fakeRecord({treeColor: 'blue'});
                expect(tree.getColorFromRow(rec)).to.be('blue');
            });
            it('reads the color from the ol layer', function() {
                var layer = new ol.layer.Vector({treeColor: 'green'});
                var rec = fakeRecord({}, {
                    getOlLayer: function() {
                        return layer;
                    }
                });
                expect(tree.getColorFromRow(rec)).to.be('green');
            });
            it('uses the first color of the children of folders', function() {
                var childWithout = fakeRecord({});
                var child = fakeRecord({treeColor: 'pink'});
                var child2 = fakeRecord({treeColor: 'black'});
                var folder = fakeRecord({}, {
                    isLeaf: function() {
                        return false;
                    },
                    childNodes: [childWithout, child, child2]
                });
                expect(tree.getColorFromRow(folder)).to.be('pink');
            });
            it('returns undefined without any color', function() {
                expect(tree.getColorFromRow(fakeRecord({}))).to.be(undefined);
            });
        });

        describe('#getCssForRow', function() {
            it('returns the default class without color', function() {
                expect(tree.getCssForRow(fakeRecord({}))).to.be(
                    'my-body-class'
                );
            });
            it('creates a stylesheet for the color once', function() {
                var color = 'rgba(1, 2, 3, 0.5)';
                var expectedCls = 'stylesheet-rgba-1-2-3-0-5-';
                createdSheets.push(expectedCls);
                var spy = sinon.spy(Ext.util.CSS, 'createStyleSheet');
                var rec = fakeRecord({treeColor: color});

                var cls = tree.getCssForRow(rec);
                var cls2 = tree.getCssForRow(rec);

                expect(cls).to.be(expectedCls);
                expect(cls2).to.be(expectedCls);
                expect(spy.calledOnce).to.be(true);
                expect(spy.firstCall.args[0]).to.contain(
                    'background-color: ' + color
                );
                expect(document.getElementById(expectedCls)).to.be.ok();
                spy.restore();
            });
            it('handles a null color', function() {
                createdSheets.push('stylesheet-null');
                var rec = fakeRecord({treeColor: 'x'});
                rec.getData = function() {
                    return {
                        get: function() {
                            return null;
                        }
                    };
                };
                expect(tree.getCssForRow(rec)).to.be('stylesheet-null');
            });
        });
    });

    describe('Rendered with a layer store', function() {
        var tree;
        var div;
        var layers;
        var store;
        var plugin;
        var toggleStub;

        beforeEach(function() {
            div = TestUtil.setupTestDiv();
            layers = [
                new ol.layer.Vector({name: 'a', treeColor: 'red'}),
                new ol.layer.Vector({name: 'b'})
            ];
            store = Ext.create('GeoExt.data.store.LayersTree', {
                layerGroup: new ol.layer.Group({layers: layers})
            });
            tree = Ext.create('BasiGX.view.panel.LegendTree', {
                store: store,
                collapsed: false,
                renderTo: div
            });
            plugin = tree.getPlugin('rowexpanderwithcomponents');
            toggleStub = sinon.stub(plugin, 'toggleRow');
        });
        afterEach(function() {
            toggleStub.restore();
            tree.destroy();
            store.destroy();
            TestUtil.teardownTestDiv(div);
            Ext.util.CSS.removeStyleSheet('stylesheet-red');
        });

        it('applies the row color classes', function() {
            var html = tree.getView().getEl().dom.innerHTML;
            expect(html).to.contain('stylesheet-red');
            expect(html).to.contain('my-body-class');
        });
        it('toggles all bodies', function() {
            tree.toggleAllBodies();
            expect(toggleStub.callCount).to.be(2);
            expect(toggleStub.firstCall.args[0]).to.be(0);
            expect(toggleStub.secondCall.args[0]).to.be(1);
        });
        it('expands only collapsed bodies', function() {
            tree.expandAllBodies();
            expect(toggleStub.callCount).to.be(2);
        });
        it('collapses only expanded bodies', function() {
            tree.collapseAllBodies();
            expect(toggleStub.callCount).to.be(0);
            var cls = plugin.rowCollapsedCls;
            Ext.fly(tree.getView().getNode(1)).removeCls(cls);
            tree.collapseAllBodies();
            expect(toggleStub.callCount).to.be(1);
            expect(toggleStub.firstCall.args[0]).to.be(1);
        });
        it('warns on illegal modes', function() {
            var warnStub = sinon.stub(Ext.log, 'warn');
            tree.setModeAllBodies('foo');
            expect(warnStub.calledOnce).to.be(true);
            expect(toggleStub.called).to.be(false);
            warnStub.restore();
        });
        it('warns while still initially collapsed', function() {
            var warnStub = sinon.stub(Ext.log, 'warn');
            tree.initiallyCollapsed = true;
            tree.toggleAllBodies();
            expect(warnStub.calledOnce).to.be(true);
            expect(toggleStub.called).to.be(false);
            tree.initiallyCollapsed = null;
            warnStub.restore();
        });
        it('warns without the row expander plugin', function() {
            var warnStub = sinon.stub(Ext.log, 'warn');
            var getPluginStub = sinon.stub(tree, 'getPlugin').returns(null);
            tree.toggleAllBodies();
            expect(warnStub.calledOnce).to.be(true);
            expect(toggleStub.called).to.be(false);
            getPluginStub.restore();
            warnStub.restore();
        });
    });

    describe('Collapse handling', function() {
        var getMapCmpStub;
        var updateSize;
        var tree;
        beforeEach(function() {
            updateSize = sinon.spy();
            getMapCmpStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
                .returns({map: {updateSize: updateSize}});
        });
        afterEach(function() {
            getMapCmpStub.restore();
            if (tree) {
                tree.destroy();
                tree = null;
            }
        });

        /**
         * Waits for the given time.
         *
         * @param {number} ms The milliseconds to wait.
         * @return {Ext.Promise} A promise resolving after the time.
         */
        function wait(ms) {
            return new Ext.Promise(function(resolve) {
                window.setTimeout(resolve, ms);
            });
        }

        it('updates the map size after collapsing', function() {
            tree = Ext.create('BasiGX.view.panel.LegendTree');
            tree.onCollapse();
            expect(updateSize.called).to.be(false);
            return wait(150).then(function() {
                expect(updateSize.called).to.be(true);
            });
        });
        it('updates the map size after expanding', function() {
            tree = Ext.create('BasiGX.view.panel.LegendTree');
            tree.onExpand();
            return wait(150).then(function() {
                expect(updateSize.calledOnce).to.be(true);
            });
        });
        it('defers collapsing for ExtJS < 6.2', function() {
            var versionStub = sinon.stub(
                BasiGX.view.panel.LegendTree.prototype,
                'isExtVersionLowerThan62'
            ).returns(true);
            var infoStub = sinon.stub(Ext.log, 'info');
            var div = TestUtil.setupTestDiv();
            tree = Ext.create('BasiGX.view.panel.LegendTree', {
                animCollapse: false,
                renderTo: div
            });
            expect(infoStub.calledOnce).to.be(true);
            expect(tree.initiallyCollapsed).to.be(null);
            expect(tree.collapsed).to.be(false);
            versionStub.restore();
            infoStub.restore();
            // collapse is delayed by 100 ms, the map update by another 100
            return wait(350).then(function() {
                expect(tree.getCollapsed()).to.be.ok();
                expect(updateSize.calledOnce).to.be(true);
                tree.destroy();
                tree = null;
                TestUtil.teardownTestDiv(div);
            });
        });
        it('knows the current ExtJS version is not lower than 6.2', function() {
            tree = Ext.create('BasiGX.view.panel.LegendTree');
            expect(tree.isExtVersionLowerThan62()).to.be(false);
        });
    });
});
