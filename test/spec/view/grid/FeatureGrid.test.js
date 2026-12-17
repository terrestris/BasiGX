Ext.Loader.syncRequire(['BasiGX.view.grid.FeatureGrid']);

describe('BasiGX.view.grid.FeatureGrid', function() {
    var testObjs;
    var mapStub;
    var div;
    var layer;
    var featureGrid;

    /**
     * Creates the features of the test layer.
     *
     * @return {Array<ol.Feature>} The features.
     */
    function createFeatures() {
        var oak = new ol.Feature({
            geometry: new ol.geom.Point([10, 20]),
            fid: 1,
            name: 'Oak',
            height: 10
        });
        oak.setId('trees.1');
        var beech = new ol.Feature({
            geometry: new ol.geom.Point([30, 40]),
            fid: 2,
            name: 'Beech',
            height: undefined
        });
        beech.setId('trees.2');
        return [oak, beech];
    }

    /**
     * Creates and renders the feature grid.
     *
     * @param {Object} cfg Additional configuration.
     * @return {BasiGX.view.grid.FeatureGrid} The feature grid.
     */
    function createGrid(cfg) {
        featureGrid = Ext.create('BasiGX.view.grid.FeatureGrid', Ext.apply({
            layer: layer,
            map: testObjs.mapComponent,
            renderTo: div,
            width: 600,
            height: 400
        }, cfg));
        return featureGrid;
    }

    /**
     * Returns the inner grid.
     *
     * @return {Ext.grid.Panel} The grid.
     */
    function innerGrid() {
        return featureGrid.down('grid');
    }

    /**
     * Returns the record of the feature with the given name.
     *
     * @param {String} name The name of the feature.
     * @return {Ext.data.Model} The record.
     */
    function recordByName(name) {
        var store = innerGrid().getStore();
        return store.getAt(store.find('name', name));
    }

    /**
     * Returns the data indices of the columns created from the schema.
     *
     * @return {Array<String>} The data indices.
     */
    function schemaColumns() {
        return Ext.Array.pluck(
            featureGrid.extractSchema(innerGrid().getStore()), 'dataIndex'
        );
    }

    beforeEach(function() {
        testObjs = TestUtil.setupTestObjects({
            mapOpts: {
                view: new ol.View({center: [0, 0], resolution: 1})
            }
        });
        mapStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
            .returns(testObjs.mapComponent);
        div = TestUtil.setupTestDiv();
        layer = new ol.layer.Vector({
            source: new ol.source.Vector({features: createFeatures()}),
            idField: 'fid'
        });
    });

    afterEach(function() {
        if (featureGrid && !featureGrid.destroyed) {
            featureGrid.destroy();
        }
        featureGrid = null;
        mapStub.restore();
        TestUtil.teardownTestDiv(div);
        TestUtil.teardownTestObjects(testObjs);
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.grid.FeatureGrid).to.not.be(undefined);
        });

        it('can be instantiated', function() {
            createGrid();
            expect(featureGrid).to.be.a(BasiGX.view.grid.FeatureGrid);
            expect(innerGrid().getStore().getCount()).to.be(2);
        });
    });

    describe('Columns', function() {
        it('creates a column per attribute', function() {
            createGrid();
            var columns = schemaColumns();
            expect(columns).to.contain('fid');
            expect(columns).to.contain('name');
            expect(columns).to.contain('height');
            expect(columns).to.not.contain('geometry');
        });
        it('skips ignored attributes', function() {
            createGrid({ignoredAttributes: ['height', 'id']});
            expect(schemaColumns()).to.not.contain('height');
        });
        it('makes all columns but the id field editable', function() {
            createGrid({enableEditing: true, enableFiltering: true});
            var cols = featureGrid.extractSchema(innerGrid().getStore());
            var byIndex = {};
            Ext.each(cols, function(c) {
                byIndex[c.dataIndex] = c;
            });
            expect(byIndex.name.editor).to.be('textfield');
            expect(byIndex.fid.editor).to.be(undefined);
            expect(byIndex.name.filter).to.be(true);
        });
        it('uses the example feature for empty layers', function() {
            layer.getSource().clear();
            createGrid({
                exampleFeature: {properties: {kind: 'tree', size: 1}}
            });
            expect(schemaColumns()).to.eql(['kind', 'size']);
        });
        it('adds a locked zoom column first', function() {
            createGrid({addZoomButton: true});
            var cols = featureGrid.extractSchema(innerGrid().getStore());
            expect(cols[0].locked).to.be(true);
            expect(cols[0].renderer()).to.contain('fa-search');
            expect(cols[0].sorter).to.be.a('function');
        });
    });

    describe('Zooming', function() {
        it('zooms to the feature of a clicked zoom cell', function() {
            createGrid({addZoomButton: true, zoomPadding: 5, maxZoom: 12});
            var fitSpy = sinon.spy(testObjs.map.getView(), 'fit');
            var record = recordByName('Oak');
            innerGrid().fireEvent('cellclick', null, null, 1, record);
            expect(fitSpy.calledOnce).to.be(true);
            var opts = fitSpy.firstCall.args[1];
            expect(opts.padding).to.eql([5, 5, 5, 5]);
            expect(opts.maxZoom).to.be(12);
        });
        it('passes padding arrays and ignores other cells', function() {
            createGrid({addZoomButton: true, zoomPadding: [1, 2, 3, 4]});
            var fitSpy = sinon.spy(testObjs.map.getView(), 'fit');
            var record = recordByName('Oak');
            innerGrid().fireEvent('cellclick', null, null, 2, record);
            expect(fitSpy.called).to.be(false);
            innerGrid().fireEvent('cellclick', null, null, 1, record);
            expect(fitSpy.firstCall.args[1].padding).to.eql([1, 2, 3, 4]);
        });
        it('does not zoom without zoom button', function() {
            createGrid({zoomPadding: 0});
            var fitSpy = sinon.spy(testObjs.map.getView(), 'fit');
            innerGrid().fireEvent('cellclick', null, null, 1,
                recordByName('Oak'));
            expect(fitSpy.called).to.be(false);
        });
    });

    describe('Highlighting', function() {
        it('adds a hidden highlight layer once', function() {
            createGrid();
            var highlight = featureGrid.highlightLayer;
            expect(testObjs.map.getLayers().getArray()).to.contain(highlight);
            expect(highlight.get(
                BasiGX.util.Layer.KEY_DISPLAY_IN_LAYERSWITCHER)).to.be(false);
            var first = featureGrid;
            var second = Ext.create('BasiGX.view.grid.FeatureGrid', {
                layer: layer,
                map: testObjs.mapComponent
            });
            expect(second.highlightLayer).to.be(highlight);
            second.destroy();
            featureGrid = first;
        });
        it('highlights the hovered feature', function() {
            createGrid();
            var record = recordByName('Oak');
            innerGrid().fireEvent('itemmouseenter', null, record);
            expect(featureGrid.highlightSource.getFeatures())
                .to.eql([record.olObject]);
            innerGrid().fireEvent('itemmouseleave');
            expect(featureGrid.highlightSource.getFeatures()).to.eql([]);
        });
        it('updates the columns when the first feature arrives', function() {
            layer.getSource().clear();
            createGrid();
            var reconfigureSpy = sinon.spy(featureGrid, 'reconfigureStore');
            layer.getSource().addFeature(createFeatures()[0]);
            expect(reconfigureSpy.calledOnce).to.be(true);
        });
    });

    describe('Selection layer', function() {
        var selectionLayer;

        beforeEach(function() {
            selectionLayer = new ol.layer.Vector({
                source: new ol.source.Vector()
            });
            createGrid({selectionLayer: selectionLayer});
        });

        it('keeps the feature ids in the grid', function() {
            expect(recordByName('Oak').olObject.getId()).to.be('trees.1');
        });
        it('adds selected rows to the selection layer', function() {
            var selModel = innerGrid().getSelectionModel();
            selModel.select(recordByName('Oak'));
            var selected = selectionLayer.getSource().getFeatures();
            expect(selected.length).to.be(1);
            expect(selected[0].getId()).to.be('trees.1');
            // selecting it again does not add it twice
            featureGrid.rowSelected(selModel, recordByName('Oak'));
            expect(selectionLayer.getSource().getFeatures().length).to.be(1);
            selModel.deselect(recordByName('Oak'));
            expect(selectionLayer.getSource().getFeatures().length).to.be(0);
        });
        it('selects rows of features added to the selection layer', function() {
            var feature = createFeatures()[1];
            selectionLayer.getSource().addFeature(feature);
            var selection = innerGrid().getSelection();
            expect(selection).to.eql([recordByName('Beech')]);
            selectionLayer.getSource().removeFeature(feature);
            expect(innerGrid().getSelection()).to.eql([]);
        });
        it('ignores features that are not in the grid', function() {
            var unknown = new ol.Feature(new ol.geom.Point([0, 0]));
            unknown.setId('trees.99');
            selectionLayer.getSource().addFeature(unknown);
            expect(innerGrid().getSelection()).to.eql([]);
        });
        it('can switch the selection layer', function() {
            var other = new ol.layer.Vector({source: new ol.source.Vector()});
            featureGrid.setSelectionLayer(other);
            selectionLayer.getSource().addFeature(createFeatures()[0]);
            expect(innerGrid().getSelection()).to.eql([]);
            other.getSource().addFeature(createFeatures()[0]);
            expect(innerGrid().getSelection()).to.eql([recordByName('Oak')]);
        });
        it('sorts selected rows first', function() {
            var oak = recordByName('Oak');
            var beech = recordByName('Beech');
            expect(featureGrid.selectionCompareFunction(oak, beech)).to.be(0);
            innerGrid().getSelectionModel().select(oak);
            expect(featureGrid.selectionCompareFunction(oak, beech)).to.be(-1);
            expect(featureGrid.selectionCompareFunction(beech, oak)).to.be(1);
            expect(featureGrid.selectionCompareFunction(oak, oak)).to.be(0);
        });
        it('does nothing without selection layer', function() {
            featureGrid.setSelectionLayer(null);
            expect(featureGrid.rowSelected(null, recordByName('Oak')))
                .to.be(undefined);
            expect(featureGrid.rowDeselected(null, recordByName('Oak')))
                .to.be(undefined);
        });
    });

    describe('Column menu', function() {
        var hadMsg;
        var oldMsg;

        beforeEach(function() {
            hadMsg = 'Msg' in Ext;
            oldMsg = Ext.Msg;
            Ext.Msg = {
                prompt: function(title, text, cb) {
                    cb('ok', 'species');
                },
                confirm: function(title, text, cb) {
                    cb('yes');
                }
            };
        });

        afterEach(function() {
            if (hadMsg) {
                Ext.Msg = oldMsg;
            } else {
                delete Ext.Msg;
            }
        });

        /**
         * Returns the header menu entry with the given text.
         *
         * @param {String} text The text of the entry.
         * @return {Ext.menu.Item} The menu entry.
         */
        function menuEntry(text) {
            var menu = innerGrid().view.headerCt.getMenu();
            return menu.down('[text=' + text + ']');
        }

        /**
         * Calls the handler of a menu entry for the given column.
         *
         * @param {String} text The text of the entry.
         * @param {String} dataIndex The data index of the column.
         */
        function useEntry(text, dataIndex) {
            var entry = menuEntry(text);
            entry.handler.call(entry, {
                up: function() {
                    return {dataIndex: dataIndex};
                }
            });
        }

        it('renames a column', function() {
            createGrid();
            useEntry('Umbenennen', 'name');
            var columns = schemaColumns();
            expect(columns).to.contain('species');
            expect(columns).to.not.contain('name');
            var original = layer.getSource().getFeatureById('trees.1');
            expect(original.get('species')).to.be('Oak');
        });
        it('deletes a column', function() {
            createGrid();
            useEntry('Löschen', 'height');
            expect(schemaColumns()).to.not.contain('height');
        });
        it('can disable renaming and removing', function() {
            createGrid({
                enableColumnRenaming: false,
                enableColumnRemoving: false
            });
            expect(menuEntry('Umbenennen')).to.be(null);
            expect(menuEntry('Löschen')).to.be(null);
        });
    });

    describe('Toolbars', function() {
        it('only adds the reload button for refreshing', function() {
            createGrid({enableRefreshButton: true});
            var reloadSpy = sinon.spy();
            featureGrid.on('reloadgrid', reloadSpy);
            var reload = featureGrid.down('button[name=featuregrid-reload-btn]');
            reload.handler();
            expect(reloadSpy.calledOnce).to.be(true);
            expect(featureGrid.down('basigx-button-digitize-point'))
                .to.be(null);
        });
        it('enables the tools of the configured geometry types', function() {
            createGrid({
                enableEditing: true,
                geometryTypes: ['Point', 'MultiPolygon']
            });
            var point = featureGrid.down('basigx-button-digitize-point');
            var line = featureGrid.down('basigx-button-digitize-line');
            var polygon = featureGrid.down('basigx-button-digitize-polygon');
            expect(point.isDisabled()).to.be(false);
            expect(point.multi).to.be(false);
            expect(line.isDisabled()).to.be(true);
            expect(polygon.isDisabled()).to.be(false);
            expect(polygon.multi).to.be(true);
        });
        it('allows multi points and lines', function() {
            createGrid({
                enableEditing: true,
                geometryTypes: ['MultiPoint', 'MultiLineString']
            });
            expect(featureGrid.down('basigx-button-digitize-point').multi)
                .to.be(true);
            expect(featureGrid.down('basigx-button-digitize-line').multi)
                .to.be(true);
            expect(featureGrid.down('basigx-button-digitize-polygon')
                .isDisabled()).to.be(true);
        });
    });

    describe('Editing', function() {
        var vm;
        var toastStub;

        beforeEach(function() {
            createGrid({
                enableEditing: true,
                geometryTypes: ['Point'],
                saveReminderDelay: 20
            });
            vm = featureGrid.getViewModel();
            toastStub = sinon.stub(Ext, 'toast');
        });

        afterEach(function() {
            toastStub.restore();
        });

        /**
         * Waits for the given time.
         *
         * @param {Number} ms The milliseconds.
         * @return {Ext.Promise} Resolves after the time.
         */
        function wait(ms) {
            return new Ext.Promise(function(resolve) {
                window.setTimeout(resolve, ms);
            });
        }

        it('adds a hidden edit layer to the map', function() {
            var editLayer = featureGrid.editLayer;
            expect(testObjs.map.getLayers().getArray()).to.contain(editLayer);
            expect(editLayer.getOpacity()).to.be(0);
            expect(editLayer.getSource().getFeatures().length).to.be(2);
        });
        it('shows the edit layer while a tool is pressed', function() {
            featureGrid.onEditButtonClick({pressed: true});
            expect(featureGrid.editLayer.getOpacity()).to.be(1);
            featureGrid.onEditButtonClick({pressed: false});
            expect(featureGrid.editLayer.getOpacity()).to.be(0);
        });
        it('starts editing when a cell is changed', function() {
            recordByName('Oak').set('name', 'Old oak');
            expect(vm.get('isEditing')).to.be(true);
            expect(vm.get('saveReminderTask')).to.be.ok();
        });
        it('reminds the user to save', function() {
            featureGrid.startEditingFeature();
            return wait(60).then(function() {
                expect(vm.get('showSaveReminder')).to.be(true);
                featureGrid.finishEditing();
                expect(vm.get('showSaveReminder')).to.be(false);
                expect(vm.get('isEditing')).to.be(false);
            });
        });
        it('reminds after the delay since the first edit', function() {
            featureGrid.setSaveReminderDelay(100);
            featureGrid.startEditingFeature();
            var task = vm.get('saveReminderTask');
            return wait(60).then(function() {
                expect(vm.get('showSaveReminder')).to.not.be(true);
                // a further edit must not postpone the reminder
                featureGrid.startEditingFeature();
                expect(vm.get('saveReminderTask')).to.be(task);
                return wait(60);
            }).then(function() {
                expect(vm.get('showSaveReminder')).to.be(true);
            });
        });
        it('starts a new reminder after the edits were finished', function() {
            featureGrid.startEditingFeature();
            var task = vm.get('saveReminderTask');
            featureGrid.finishEditing();
            featureGrid.startEditingFeature();
            expect(vm.get('saveReminderTask')).to.be.ok();
            expect(vm.get('saveReminderTask')).to.not.be(task);
        });
        it('tracks modified, removed and added geometries', function() {
            var editSource = featureGrid.editLayer.getSource();
            var oak = recordByName('Oak').olObject;
            featureGrid.onChangeFeature(oak);
            expect(vm.get('featuresWithModifiedGeometries')).to.eql([1]);
            editSource.removeFeature(recordByName('Beech').olObject);
            expect(vm.get('featuresWithRemovedGeometries')).to.eql([2]);
            expect(vm.get('newFeaturesAdded')).to.be(false);
            editSource.addFeature(new ol.Feature({
                geometry: new ol.geom.Point([1, 1]),
                name: 'New'
            }));
            expect(vm.get('newFeaturesAdded')).to.be(true);
            expect(featureGrid.didGeometryChange()).to.be(true);
        });
        it('reports no geometry change initially', function() {
            expect(featureGrid.didGeometryChange()).to.be(false);
        });
        it('collects the modified features', function() {
            var oakRecord = recordByName('Oak');
            oakRecord.set('name', 'Old oak');
            featureGrid.onChangeFeature(recordByName('Beech').olObject);
            var modified = featureGrid.getModifiedFeatures(
                innerGrid().getStore());
            expect(modified.length).to.be(2);
            var byId = {};
            Ext.each(modified, function(f) {
                byId[f.getId()] = f;
            });
            expect(byId[1].get('name')).to.be('Old oak');
            expect(byId[1].getGeometry()).to.be(undefined);
            expect(byId[2].getGeometry().getCoordinates()).to.eql([30, 40]);
        });
        it('collects added and deleted features', function() {
            featureGrid.editLayer.getSource().addFeature(new ol.Feature({
                geometry: new ol.geom.Point([1, 1]),
                name: 'New'
            }));
            var added = featureGrid.getAddedFeatures(innerGrid().getStore());
            expect(added.length).to.be(1);
            expect(added[0].get('name')).to.be('New');
            expect(added[0].get('id')).to.be(undefined);
            vm.set('featuresWithRemovedGeometries', [2]);
            var deleted = featureGrid.getDeletedFeatures();
            expect(deleted.length).to.be(1);
            expect(deleted[0].getId()).to.be(2);
        });
        it('returns no geometry for unknown features', function() {
            expect(featureGrid.getEditGeometryForFeature(99)).to.be(undefined);
        });
        it('sends the changes via WFS-T', function() {
            var transactStub = sinon.stub(BasiGX.util.WFST, 'transact')
                .returns(Ext.Promise.resolve());
            featureGrid.performWfst(layer, ['i'], ['u'], ['d']);
            transactStub.restore();
            expect(transactStub.firstCall.args[0]).to.eql({
                layer: layer,
                wfstInserts: ['i'],
                wfstUpdates: ['u'],
                wfstDeletes: ['d']
            });
        });
        it('saves the changes', function() {
            var wfstStub = sinon.stub(featureGrid, 'performWfst')
                .returns(Ext.Promise.resolve());
            var savedSpy = sinon.spy();
            featureGrid.on('geometrieseditedandsaved', savedSpy);
            var oak = recordByName('Oak');
            oak.set('name', 'Old oak');
            featureGrid.onChangeFeature(oak.olObject);
            featureGrid.onSaveClick();
            return wait(10).then(function() {
                var updates = wfstStub.firstCall.args[2];
                expect(updates.length).to.be(1);
                expect(toastStub.calledWith('Änderungen erfolgreich ' +
                    'gespeichert.')).to.be(true);
                expect(savedSpy.calledOnce).to.be(true);
                expect(vm.get('isEditing')).to.be(false);
                expect(vm.get('featuresWithModifiedGeometries')).to.eql([]);
                expect(oak.dirty).to.be(false);
            });
        });
        it('does not fire the geometry event for attribute changes', function() {
            sinon.stub(featureGrid, 'performWfst')
                .returns(Ext.Promise.resolve());
            var savedSpy = sinon.spy();
            featureGrid.on('geometrieseditedandsaved', savedSpy);
            recordByName('Oak').set('name', 'Old oak');
            featureGrid.onSaveClick();
            return wait(10).then(function() {
                expect(savedSpy.called).to.be(false);
            });
        });
        it('informs about failed saving', function() {
            sinon.stub(featureGrid, 'performWfst')
                .returns(Ext.Promise.reject('locked'));
            recordByName('Oak').set('name', 'Old oak');
            featureGrid.onSaveClick();
            return wait(10).then(function() {
                expect(toastStub.calledWith('Änderungen konnten nicht ' +
                    'gespeichert werden.')).to.be(true);
                expect(vm.get('isEditing')).to.be(false);
            });
        });
        it('discards the changes on cancel', function() {
            var oldEditLayer = featureGrid.editLayer;
            var oak = recordByName('Oak');
            oak.set('name', 'Old oak');
            featureGrid.onChangeFeature(oak.olObject);
            var completeSpy = sinon.spy(
                featureGrid.getCellEditingPlugin(), 'completeEdit');
            featureGrid.onCancelClick();
            expect(completeSpy.calledOnce).to.be(true);
            expect(vm.get('isEditing')).to.be(false);
            expect(vm.get('featuresWithModifiedGeometries')).to.eql([]);
            expect(featureGrid.editLayer).to.not.be(oldEditLayer);
            var layers = testObjs.map.getLayers().getArray();
            expect(layers).to.not.contain(oldEditLayer);
            expect(layers).to.contain(featureGrid.editLayer);
            // the store shows the reset edit layer again
            expect(recordByName('Oak').olObject).to.be.ok();
            expect(featureGrid.query('buttongroup').length).to.be(1);
        });
        it('finds the cell editing plugin', function() {
            expect(featureGrid.getCellEditingPlugin().ptype)
                .to.be('cellediting');
        });
        it('resets all digitize buttons', function() {
            var point = featureGrid.down('basigx-button-digitize-point');
            point.setPressed(true);
            featureGrid.resetAllButtons();
            expect(point.pressed).to.be(false);
        });
        it('removes the edit layer and the reminder on destroy', function() {
            var editLayer = featureGrid.editLayer;
            featureGrid.startEditingFeature();
            var task = vm.get('saveReminderTask');
            var cancelSpy = sinon.spy(task, 'cancel');
            featureGrid.destroy();
            expect(cancelSpy.calledOnce).to.be(true);
            expect(testObjs.map.getLayers().getArray())
                .to.not.contain(editLayer);
        });
        it('tracks geometry changes of the move and modify tools', function() {
            var oak = recordByName('Oak').olObject;
            var evt = {features: new ol.Collection([oak])};
            featureGrid.down('basigx-button-digitize-move-object')
                .fireEvent('featurechanged', evt);
            expect(vm.get('featuresWithModifiedGeometries')).to.eql([1]);
            vm.set('featuresWithModifiedGeometries', []);
            featureGrid.down('basigx-button-digitize-modify-object')
                .fireEvent('featurechanged', evt);
            expect(vm.get('featuresWithModifiedGeometries')).to.eql([1]);
        });
    });
});
