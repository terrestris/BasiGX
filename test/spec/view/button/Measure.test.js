Ext.Loader.syncRequire(['BasiGX.view.button.Measure']);

describe('BasiGX.view.button.Measure', function() {

    var btn;
    var buttonDiv;
    var testObjs;
    var getMapCmpStub;

    beforeEach(function() {
        testObjs = TestUtil.setupTestObjects();
        getMapCmpStub = sinon.stub(BasiGX.util.Map, 'getMapComponent')
            .returns(testObjs.mapComponent);
        buttonDiv = TestUtil.setupTestDiv();
        btn = Ext.create('BasiGX.view.button.Measure', {
            renderTo: buttonDiv
        });
    });

    afterEach(function() {
        if (btn) {
            btn.destroy();
        }
        getMapCmpStub.restore();
        TestUtil.teardownTestObjects(testObjs);
        TestUtil.teardownTestDiv(buttonDiv);
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.button.Measure).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            var myBtn = Ext.create('BasiGX.view.button.Measure');
            expect(myBtn).to.be.a(BasiGX.view.button.Measure);
            // teardown
            myBtn.destroy();
        });
    });

    describe('Static methods', function() {
        describe('#CSS_CLASSES.toSelector', function() {
            var toSelector = BasiGX.view.button.Measure.CSS_CLASSES.toSelector;
            it('transforms space separated string into CSS-selectors',
                function() {
                    expect(toSelector('a')).to.be('.a');
                    expect(toSelector('  a  ')).to.be('.a');
                    expect(toSelector('a b')).to.be('.a.b');
                    expect(toSelector('a   b')).to.be('.a.b');
                    expect(toSelector('  a b  ')).to.be('.a.b');
                    expect(toSelector('  a   b  ')).to.be('.a.b');
                    expect(toSelector('a b c d')).to.be('.a.b.c.d');
                    expect(toSelector('  a   b   c   d  ')).to.be('.a.b.c.d');
                }
            );
            it('throws un unexpected input',
                function() {
                    expect(toSelector).withArgs(undefined).to.throwException();
                    expect(toSelector).withArgs('').to.throwException();
                    expect(toSelector).withArgs(null).to.throwException();
                }
            );
        });
    });

    describe('Instantiation', function() {

        it('can be instanciated', function() {
            expect(btn).to.be.a(BasiGX.view.button.Measure);
        });

        it('is autoconfigured with a map', function() {
            expect(btn.map).to.be.ok();
            expect(btn.map).to.be.a(ol.Map);
            expect(btn.map).to.be(testObjs.map);
        });

        it('automatically adds a vector layer', function() {
            expect(btn.map.getLayers().getLength()).to.be(1);
            expect(btn.map.getLayers().item(0)).to.be.a(ol.layer.Vector);
        });

        it('ensures the vector layer is correctly configured', function() {
            var vectorLayer = btn.map.getLayers().item(0);
            var LayerUtil = BasiGX.util.Layer;

            var expectedName = LayerUtil.NAME_MEASURE_LAYER;
            var showInLayerSwitcherKey = LayerUtil.KEY_DISPLAY_IN_LAYERSWITCHER;

            expect(vectorLayer.get('name')).to.be(expectedName);
            expect(vectorLayer.get(showInLayerSwitcherKey)).to.be(false);
        });

        it('ensures the vector layer style is correct', function() {
            var vectorLayer = btn.map.getLayers().item(0);
            var vectorStyle = vectorLayer.getStyle();

            var fill = vectorStyle.getFill();
            var stroke = vectorStyle.getStroke();
            var image = vectorStyle.getImage();

            expect(fill.getColor()).to.be(btn.fillColor);
            expect(stroke.getColor()).to.be(btn.strokeColor);
            expect(image.getFill().getColor()).to.be(btn.fillColor);
        });

        it('assigns the created layer to `measureVectorLayer`', function() {
            var vectorLayer = btn.map.getLayers().item(0);
            expect(vectorLayer).to.be(btn.measureVectorLayer);
        });

        it('creates an ol.interaction.Draw', function() {
            var draw = btn.drawAction;
            expect(draw).to.be.ok();
            expect(draw).to.be.an(ol.interaction.Draw);
        });

        it('ensures the ol.interaction.Draw is deactivated', function() {
            var draw = btn.drawAction;
            expect(draw.getActive()).to.be(false);
        });
    });

    describe('#drawTypeByMeasureType', function() {
        it('returns "MultiLineString" for measureType "line"', function() {
            btn.measureType = 'line';
            expect(btn.drawTypeByMeasureType()).to.be('MultiLineString');
        });
        it('returns "MultiLineString" for measureType "angle"', function() {
            btn.measureType = 'angle';
            expect(btn.drawTypeByMeasureType()).to.be('MultiLineString');
        });
        it('returns "MultiPolygon" for measureType "polygon"', function() {
            btn.measureType = 'polygon';
            expect(btn.drawTypeByMeasureType()).to.be('MultiPolygon');
        });
        it('returns "MultiLineString" for anything else', function() {
            btn.measureType = 'humpty-dumpty';
            expect(btn.drawTypeByMeasureType()).to.be('MultiLineString');
        });
    });

    describe('#btnTextByType', function() {
        it('returns different valid values for supported measureTypes',
            function() {
                btn.measureType = 'line';
                var gotForLine = btn.btnTextByType();
                btn.measureType = 'polygon';
                var gotForPolygon = btn.btnTextByType();
                btn.measureType = 'angle';
                var gotForAngle = btn.btnTextByType();

                expect(gotForLine).not.to.be(gotForPolygon);
                expect(gotForLine).not.to.be(gotForAngle);
                expect(gotForPolygon).not.to.be(gotForAngle);

                expect(gotForLine).to.match(/\{/);
                expect(gotForPolygon).to.match(/\{/);
                expect(gotForAngle).to.match(/\{/);
                expect(gotForLine).to.match(/\}/);
                expect(gotForPolygon).to.match(/\}/);
                expect(gotForAngle).to.match(/\}/);
            }
        );
        it('returns `undefined` for anything else', function() {
            btn.measureType = 'humpty-dumpty';
            expect(btn.btnTextByType()).to.be(undefined);
        });
    });

    describe('#cleanUp', function() {
        it('deactivates the draw action', function() {
            // setup
            var draw = btn.drawAction;
            expect(draw.getActive()).to.be(false);
            btn.toggle();
            expect(draw.getActive()).to.be(true);

            // call method
            btn.cleanUp();

            // test expectation
            expect(draw.getActive()).to.be(false);
        });
        it('calls ol.Observable.unByKey to remove event handlers', function() {
            // setup
            btn.toggle();
            var spy = sinon.spy(ol.Observable, 'unByKey');

            // call method
            btn.cleanUp();

            expect(spy.called).to.be(true);

            ol.Observable.unByKey.restore();
        });
        it('calls #cleanUpToolTips to remove tooltips', function() {
            var spy = sinon.spy(btn, 'cleanUpToolTips');
            btn.cleanUp();

            expect(spy.called).to.be(true);

            btn.cleanUpToolTips.restore();
        });
        it('removes any features of the vector source', function() {
            // setup
            var vectorSource = btn.measureVectorLayer.getSource();
            var feature = new ol.Feature({
                geometry: new ol.geom.MultiLineString([[[1, 2], [3, 4]]])
            });
            vectorSource.addFeature(feature);
            expect(vectorSource.getFeatures()).to.have.length(1);

            btn.cleanUp();

            expect(vectorSource.getFeatures()).to.have.length(0);
        });
    });

    describe('#angle', function() {
        it('calculates the angle in deegrees', function() {
            var start = [0, 0];
            var ends = [
                [1, 0], // east, 3 o'clock
                [1, -1], // south-east, between 4 and 5 o'clock
                [0, -1], // south, 6 o'clock
                [-1, -1], // south-west, between 7 and 8 o'clock
                [-1, 0], // west, 9 o'clock
                [-1, 1], // north-west, between 10 and 11 o'clock
                [0, 1], // north, 12 o'clock
                [1, 1] // north-east, between 1 and 2 o'clock
            ];
            var expectedAngles = [
                180,
                135,
                90,
                45,
                0,
                -45,
                -90,
                -135
            ];
            expect(ends.length).to.be(expectedAngles.length);
            Ext.each(ends, function(end, index) {
                var got = btn.angle(start, end);
                expect(got).to.be(expectedAngles[index]);
            });
        });
    });

    describe('#angle360', function() {
        it('calculates the angle in deegrees', function() {
            var start = [0, 0];
            var ends = [
                [1, 0], // east, 3 o'clock
                [1, -1], // south-east, between 4 and 5 o'clock
                [0, -1], // south, 6 o'clock
                [-1, -1], // south-west, between 7 and 8 o'clock
                [-1, 0], // west, 9 o'clock
                [-1, 1], // north-west, between 10 and 11 o'clock
                [0, 1], // north, 12 o'clock
                [1, 1] // north-east, between 1 and 2 o'clock
            ];
            var expectedAngles = [
                180,
                135,
                90,
                45,
                0,
                315,
                270,
                225
            ];
            expect(ends.length).to.be(expectedAngles.length);
            Ext.each(ends, function(end, index) {
                var got = btn.angle360(start, end);
                expect(got).to.be(expectedAngles[index]);
            });
        });
    });

    describe('#makeClockwise', function() {
        it('returns a clockwised version of an angle', function() {
            expect(btn.makeClockwise(0)).to.be(360);
            expect(btn.makeClockwise(45)).to.be(315);
            expect(btn.makeClockwise(90)).to.be(270);
            expect(btn.makeClockwise(135)).to.be(225);
            expect(btn.makeClockwise(180)).to.be(180);
            expect(btn.makeClockwise(225)).to.be(135);
            expect(btn.makeClockwise(270)).to.be(90);
            expect(btn.makeClockwise(315)).to.be(45);
            expect(btn.makeClockwise(360)).to.be(0);
        });
    });

    describe('#makeZeroDegreesAtNorth', function() {
        it('shifts a calculates the angle so 0° is in the north', function() {
            var start = [0, 0];
            var ends = [
                [1, 0], // east, 3 o'clock
                [1, -1], // south-east, between 4 and 5 o'clock
                [0, -1], // south, 6 o'clock
                [-1, -1], // south-west, between 7 and 8 o'clock
                [-1, 0], // west, 9 o'clock
                [-1, 1], // north-west, between 10 and 11 o'clock
                [0, 1], // north, 12 o'clock
                [1, 1] // north-east, between 1 and 2 o'clock
            ];
            var expectedAngles = [
                270,
                225,
                180,
                135,
                90,
                45,
                360, // also 0
                315
            ];
            expect(ends.length).to.be(expectedAngles.length);
            Ext.each(ends, function(end, index) {
                var angle = btn.angle360(start, end);
                var got = btn.makeZeroDegreesAtNorth(angle);
                expect(got).to.be(expectedAngles[index]);
            });
        });
    });

    describe('#formatAngle', function() {
        it('formats the angle of a multiline as expected', function() {
            var start = [0, 0];
            var ends = [
                [1, 0], // east, 3 o'clock
                [1, -1], // south-east, between 4 and 5 o'clock
                [0, -1], // south, 6 o'clock
                [-1, -1], // south-west, between 7 and 8 o'clock
                [-1, 0], // west, 9 o'clock
                [-1, 1], // north-west, between 10 and 11 o'clock
                [0, 1], // north, 12 o'clock
                [1, 1] // north-east, between 1 and 2 o'clock
            ];
            var lines = [];
            Ext.each(ends, function(end) {
                lines.push(
                    new ol.geom.LineString([start, end])
                );
            });
            var expectedAngles = [
                '90.00°',
                '135.00°',
                '180.00°',
                '225.00°',
                '270.00°',
                '315.00°',
                '0.00°', // also 0°
                '45.00°'
            ];
            expect(ends.length).to.be(expectedAngles.length);
            expect(lines.length).to.be(expectedAngles.length);
            Ext.each(lines, function(line, index) {
                var angle = btn.formatAngle(line);
                expect(angle).to.be(expectedAngles[index]);
            });
        });
    });

    describe('#formatArea', function() {
        it('formats the area of a polygon as expected', function() {

            var vertices = [[0, 0], [0, 5], [5, 5], [5, 0], [0, 0]];
            var geom = new ol.geom.Polygon([vertices]);

            var area = btn.formatArea(geom);
            expect(area).to.be('24.94 m<sup>2</sup>');
        });
    });

    describe('#btnTooltipByType', function() {
        it('returns the tooltip binding for supported measureTypes',
            function() {
                btn.measureType = 'line';
                expect(btn.btnTooltipByType()).to.be('{tooltipLine}');
                btn.measureType = 'polygon';
                expect(btn.btnTooltipByType()).to.be('{tooltipPoly}');
                btn.measureType = 'angle';
                expect(btn.btnTooltipByType()).to.be('{tooltipAngle}');
                btn.measureType = 'humpty-dumpty';
                expect(btn.btnTooltipByType()).to.be(undefined);
            }
        );
    });

    describe('#drawInteractionByMeasureType', function() {
        it('never draws freehand', function() {
            expect(btn.drawAction.freehandCondition_()).to.be(false);
        });
        it('limits angle measurements to two points', function() {
            btn.measureType = 'angle';
            var draw = btn.drawInteractionByMeasureType();
            expect(draw.maxPoints_).to.be(2);
        });
    });

    describe('#onDrawInteractionActiveChange', function() {
        it('creates and removes the tooltips', function() {
            var overlays = testObjs.map.getOverlays();
            btn.drawAction.setActive(true);
            expect(btn.helpTooltip).to.be.an(ol.Overlay);
            expect(btn.measureTooltip).to.be.an(ol.Overlay);
            expect(overlays.getArray()).to.contain(btn.helpTooltip);
            expect(overlays.getArray()).to.contain(btn.measureTooltip);
            btn.drawAction.setActive(false);
            expect(btn.helpTooltip).to.be(null);
            expect(btn.measureTooltip).to.be(null);
            expect(btn.helpTooltipElement).to.be(null);
            expect(btn.measureTooltipElement).to.be(null);
            expect(overlays.getLength()).to.be(0);
        });
        it('does not create tooltips twice', function() {
            btn.drawAction.setActive(true);
            var help = btn.helpTooltip;
            var measure = btn.measureTooltip;
            btn.createHelpTooltip();
            btn.createMeasureTooltip();
            expect(btn.helpTooltip).to.be(help);
            expect(btn.measureTooltip).to.be(measure);
            expect(testObjs.map.getOverlays().getLength()).to.be(2);
        });
    });

    describe('#removeHelpTooltip / #removeMeasureTooltip', function() {
        it('removes elements from a parent if set', function() {
            btn.drawAction.setActive(true);
            var parent = {removeChild: sinon.spy()};
            var helpEl = btn.helpTooltipElement;
            var measureEl = btn.measureTooltipElement;
            helpEl.parent = parent;
            measureEl.parent = parent;
            btn.removeHelpTooltip();
            btn.removeMeasureTooltip();
            expect(parent.removeChild.calledWith(helpEl)).to.be(true);
            expect(parent.removeChild.calledWith(measureEl)).to.be(true);
        });
        it('can be called without tooltips', function() {
            btn.removeHelpTooltip();
            btn.removeMeasureTooltip();
            expect(btn.helpTooltip).to.be(null);
            expect(btn.measureTooltip).to.be(null);
        });
    });

    describe('#onBtnToggle', function() {
        it('activates drawing and registers the listeners', function() {
            btn.toggle(true);
            expect(btn.drawAction.getActive()).to.be(true);
            expect(btn.eventKeys.drawstart).to.be.ok();
            expect(btn.eventKeys.drawend).to.be.ok();
            expect(btn.eventKeys.pointermove).to.be.ok();
            expect(btn.drawAction.hasListener('drawstart')).to.be(true);
            expect(testObjs.map.hasListener('pointermove')).to.be(true);
            btn.toggle(false);
            expect(btn.drawAction.getActive()).to.be(false);
            expect(btn.drawAction.hasListener('drawstart')).to.be(false);
        });
    });

    describe('#cleanUpToolTips', function() {
        it('removes the created overlays and divs', function() {
            var parent = document.createElement('div');
            var div = document.createElement('div');
            var orphan = document.createElement('div');
            parent.appendChild(div);
            var overlay = new ol.Overlay({element: orphan});
            testObjs.map.addOverlay(overlay);
            btn.createdTooltipOverlays = [overlay];
            btn.createdTooltipDivs = [div, orphan, null];

            btn.cleanUpToolTips();

            expect(parent.childNodes).to.have.length(0);
            expect(testObjs.map.getOverlays().getLength()).to.be(0);
            expect(btn.createdTooltipOverlays).to.eql([]);
            expect(btn.createdTooltipDivs).to.eql([]);
        });
    });

    describe('#addMeasureStopToolTip', function() {
        beforeEach(function() {
            btn.createdTooltipDivs = [];
            btn.createdTooltipOverlays = [];
        });
        it('does nothing without a sketch', function() {
            btn.sketch = null;
            btn.addMeasureStopToolTip({coordinate: [0, 0]});
            expect(btn.createdTooltipOverlays).to.have.length(0);
        });
        it('adds a static tooltip with the current length', function() {
            btn.sketch = new ol.Feature(
                new ol.geom.LineString([[0, 0], [1000, 0]])
            );
            btn.addMeasureStopToolTip({coordinate: [1000, 0]});
            expect(btn.createdTooltipOverlays).to.have.length(1);
            var overlay = btn.createdTooltipOverlays[0];
            expect(overlay.getPosition()).to.eql([1000, 0]);
            var el = overlay.getElement();
            expect(el.className).to.contain('basigx-measure-tooltip-static');
            expect(el.innerHTML).to.be(btn.formatLength(
                btn.sketch.getGeometry()
            ));
            expect(btn.createdTooltipDivs).to.eql([el]);
        });
        it('uses the area for polygons', function() {
            btn.measureType = 'polygon';
            btn.sketch = new ol.Feature(new ol.geom.Polygon([[
                [0, 0], [0, 100], [100, 100], [100, 0], [0, 0]
            ]]));
            btn.addMeasureStopToolTip({coordinate: [0, 0]});
            var el = btn.createdTooltipOverlays[0].getElement();
            expect(el.innerHTML).to.contain('m<sup>2</sup>');
        });
        it('does not add a tooltip for zero values', function() {
            btn.sketch = new ol.Feature(
                new ol.geom.LineString([[0, 0], [0, 0]])
            );
            btn.addMeasureStopToolTip({coordinate: [0, 0]});
            expect(btn.createdTooltipOverlays).to.have.length(0);
        });
    });

    describe('#drawStart', function() {
        beforeEach(function() {
            btn.toggle(true);
        });
        it('remembers the sketch', function() {
            var feat = new ol.Feature();
            btn.drawStart({feature: feat});
            expect(btn.sketch).to.be(feat);
            expect(btn.eventKeys.click).to.not.be.ok();
        });
        it('listens to clicks if measure info on clicked points is shown',
            function() {
                btn.showMeasureInfoOnClickedPoints = true;
                btn.drawStart({feature: new ol.Feature()});
                expect(btn.eventKeys.click).to.be.ok();
                expect(testObjs.map.hasListener('click')).to.be(true);
            }
        );
        it('removes a previous drawing if only one is allowed', function() {
            var source = btn.measureVectorLayer.getSource();
            source.addFeature(new ol.Feature());
            var cleanSpy = sinon.spy(btn, 'cleanUpToolTips');
            btn.drawStart({feature: new ol.Feature()});
            expect(source.getFeatures()).to.have.length(0);
            expect(cleanSpy.calledOnce).to.be(true);
            cleanSpy.restore();
        });
        it('keeps previous drawings if multiple are allowed', function() {
            btn.allowOnlyOneDrawing = false;
            var source = btn.measureVectorLayer.getSource();
            source.addFeature(new ol.Feature());
            btn.drawStart({feature: new ol.Feature()});
            expect(source.getFeatures()).to.have.length(1);
        });
    });

    describe('#drawEnd', function() {
        beforeEach(function() {
            btn.toggle(true);
        });
        it('makes the measure tooltip static', function() {
            btn.sketch = new ol.Feature();
            btn.drawEnd();
            expect(btn.sketch).to.be(null);
            expect(btn.measureTooltipElement.className).to.contain(
                'basigx-measure-tooltip-static'
            );
            expect(btn.measureTooltip.getOffset()).to.eql([0, -7]);
        });
        it('replaces the measure tooltip if measure info on clicked ' +
            'points is shown', function() {
            btn.showMeasureInfoOnClickedPoints = true;
            btn.drawStart({feature: new ol.Feature()});
            var oldTooltip = btn.measureTooltip;
            var unByKeySpy = sinon.spy(ol.Observable, 'unByKey');
            btn.drawEnd();
            expect(unByKeySpy.calledWith(btn.eventKeys.click)).to.be(true);
            unByKeySpy.restore();
            var overlays = testObjs.map.getOverlays().getArray();
            expect(overlays).to.not.contain(oldTooltip);
            expect(overlays).to.contain(btn.measureTooltip);
            expect(btn.measureTooltipElement.className).to.contain(
                'basigx-measure-tooltip-dynamic'
            );
        });
    });

    describe('#pointerMoveHandler', function() {
        var evt;
        beforeEach(function() {
            btn.toggle(true);
            evt = {coordinate: [10, 20], dragging: false};
        });
        it('ignores dragging', function() {
            evt.dragging = true;
            btn.pointerMoveHandler(evt);
            expect(btn.helpTooltip.getPosition()).to.be(undefined);
        });
        it('ignores moves without tooltips', function() {
            btn.removeHelpTooltip();
            btn.pointerMoveHandler(evt);
            expect(btn.measureTooltip.getPosition()).to.be(undefined);
        });
        it('shows the help message before drawing', function() {
            btn.pointerMoveHandler(evt);
            expect(btn.helpTooltipElement.innerHTML).to.be(
                'Klicken zum Messen'
            );
            expect(btn.helpTooltip.getPosition()).to.eql([10, 20]);
        });
        it('shows the length while drawing lines', function() {
            btn.sketch = new ol.Feature(
                new ol.geom.LineString([[0, 0], [5, 5]])
            );
            btn.pointerMoveHandler(evt);
            expect(btn.helpTooltipElement.innerHTML).to.be(
                'Klicken zum Zeichnen der Strecke'
            );
            expect(btn.measureTooltipElement.innerHTML).to.contain(' m');
            expect(btn.measureTooltip.getPosition()).to.eql([5, 5]);
        });
        it('shows the area while drawing polygons', function() {
            btn.measureType = 'polygon';
            btn.sketch = new ol.Feature(new ol.geom.Polygon([[
                [0, 0], [0, 10], [10, 10], [10, 0], [0, 0]
            ]]));
            btn.pointerMoveHandler(evt);
            expect(btn.helpTooltipElement.innerHTML).to.be(
                'Klicken zum Zeichnen der Fläche'
            );
            expect(btn.measureTooltipElement.innerHTML).to.contain(
                'm<sup>2</sup>'
            );
            // the interior point
            var pos = btn.measureTooltip.getPosition();
            expect(pos.slice(0, 2)).to.eql([5, 5]);
        });
        it('shows the angle while drawing angles', function() {
            btn.measureType = 'angle';
            btn.sketch = new ol.Feature(
                new ol.geom.LineString([[0, 0], [0, 10]])
            );
            btn.pointerMoveHandler(evt);
            expect(btn.helpTooltipElement.innerHTML).to.be(
                'Klicken zum Zeichnen des Winkels'
            );
            expect(btn.measureTooltipElement.innerHTML).to.be('0.00°');
            expect(btn.measureTooltip.getPosition()).to.eql([0, 10]);
        });
    });

    describe('#formatLength', function() {
        it('measures geodesic lengths', function() {
            var line = new ol.geom.LineString([
                ol.proj.fromLonLat([7, 50]),
                ol.proj.fromLonLat([7, 50.001])
            ]);
            // ~111 m on the sphere
            var length = parseFloat(btn.formatLength(line));
            expect(length).to.be.within(110, 112);
            expect(btn.formatLength(line)).to.contain(' m');
        });
        it('switches to km for large values', function() {
            var line = new ol.geom.LineString([
                ol.proj.fromLonLat([7, 50]),
                ol.proj.fromLonLat([7, 51])
            ]);
            expect(btn.formatLength(line)).to.contain(' km');
            btn.switchToKmOnLargeValues = false;
            expect(btn.formatLength(line)).to.not.contain('km');
        });
        it('measures planar lengths if not geodesic', function() {
            btn.geodesic = false;
            var line = new ol.geom.LineString([[0, 0], [3, 4]]);
            expect(btn.formatLength(line)).to.be('5 m');
            line = new ol.geom.LineString([[0, 0], [3000, 4000]]);
            expect(btn.formatLength(line)).to.be('5 km');
        });
    });

    describe('#formatArea (variants)', function() {
        it('measures planar areas if not geodesic', function() {
            btn.geodesic = false;
            var small = new ol.geom.Polygon([[
                [0, 0], [0, 10], [10, 10], [10, 0], [0, 0]
            ]]);
            expect(btn.formatArea(small)).to.be('100 m<sup>2</sup>');
            var large = new ol.geom.Polygon([[
                [0, 0], [0, 2000], [1000, 2000], [1000, 0], [0, 0]
            ]]);
            expect(btn.formatArea(large)).to.be('2 km<sup>2</sup>');
        });
    });

    describe('#formatAngle (variants)', function() {
        it('returns an empty string for less than two coordinates',
            function() {
                var line = new ol.geom.LineString([[0, 0]]);
                expect(btn.formatAngle(line)).to.be('');
            }
        );
    });
});
