Ext.Loader.syncRequire(['BasiGX.util.SldOpenlayersConverter']);

describe('BasiGX.util.SldOpenlayersConverter', function() {
    var converter;

    /**
     * Wraps the passed rules in a complete SLD document.
     *
     * @param {String} rules The `sld:Rule` elements.
     * @return {String} The SLD document.
     */
    function wrapRules(rules) {
        return '<sld:StyledLayerDescriptor ' +
            'xmlns="http://www.opengis.net/sld" ' +
            'xmlns:sld="http://www.opengis.net/sld" ' +
            'xmlns:ogc="http://www.opengis.net/ogc" ' +
            'xmlns:gml="http://www.opengis.net/gml" ' +
            'xmlns:xlink="http://www.w3.org/1999/xlink" version="1.0.0">' +
            '<sld:NamedLayer>' +
            '<sld:Name>layer</sld:Name>' +
            '<sld:UserStyle>' +
            '<sld:Name>my-style</sld:Name>' +
            '<sld:FeatureTypeStyle>' +
            rules +
            '</sld:FeatureTypeStyle>' +
            '</sld:UserStyle>' +
            '</sld:NamedLayer>' +
            '</sld:StyledLayerDescriptor>';
    }

    /**
     * Returns a rule with a point symbolizer using the passed mark.
     *
     * @param {String} wellKnownName The well known name of the mark.
     * @return {String} The `sld:Rule` element.
     */
    function markRule(wellKnownName) {
        return '<sld:Rule>' +
            '<sld:Name>point</sld:Name>' +
            '<sld:PointSymbolizer>' +
            '<sld:Graphic>' +
            '<sld:Mark>' +
            '<sld:WellKnownName>' + wellKnownName + '</sld:WellKnownName>' +
            '<sld:Fill>' +
            '<sld:CssParameter name="fill">#ff0000</sld:CssParameter>' +
            '<sld:CssParameter name="fill-opacity">0.5</sld:CssParameter>' +
            '</sld:Fill>' +
            '<sld:Stroke>' +
            '<sld:CssParameter name="stroke">#0000ff</sld:CssParameter>' +
            '<sld:CssParameter name="stroke-width">2</sld:CssParameter>' +
            '</sld:Stroke>' +
            '</sld:Mark>' +
            '<sld:Size>8</sld:Size>' +
            '</sld:Graphic>' +
            '</sld:PointSymbolizer>' +
            '</sld:Rule>';
    }

    var lineRule = '<sld:Rule>' +
        '<sld:Name>line</sld:Name>' +
        '<sld:LineSymbolizer>' +
        '<sld:Stroke>' +
        '<sld:CssParameter name="stroke">#00ff00</sld:CssParameter>' +
        '<sld:CssParameter name="stroke-width">3</sld:CssParameter>' +
        '<sld:CssParameter name="stroke-opacity">0.25</sld:CssParameter>' +
        '</sld:Stroke>' +
        '</sld:LineSymbolizer>' +
        '</sld:Rule>';

    var polygonRule = '<sld:Rule>' +
        '<sld:Name>polygon</sld:Name>' +
        '<ogc:Filter>' +
        '<ogc:PropertyIsEqualTo>' +
        '<ogc:PropertyName>type</ogc:PropertyName>' +
        '<ogc:Literal>forest</ogc:Literal>' +
        '</ogc:PropertyIsEqualTo>' +
        '</ogc:Filter>' +
        '<sld:PolygonSymbolizer>' +
        '<sld:Fill>' +
        '<sld:CssParameter name="fill">#ffff00</sld:CssParameter>' +
        '</sld:Fill>' +
        '<sld:Stroke>' +
        '<sld:CssParameter name="stroke">#000000</sld:CssParameter>' +
        '<sld:CssParameter name="stroke-width">1</sld:CssParameter>' +
        '</sld:Stroke>' +
        '</sld:PolygonSymbolizer>' +
        '</sld:Rule>';

    var sld = wrapRules(markRule('circle') + lineRule + polygonRule);

    /**
     * Returns the symbolizers of the rule at the given index of the passed
     * SLD string.
     *
     * @param {String} sldString The SLD document.
     * @param {Number} idx The index of the rule.
     * @return {Array} The symbolizers of the rule.
     */
    function symbolizersOfRule(sldString, idx) {
        var obj = converter.toSldObject(sldString);
        return converter.rulesFromSldObject(obj)[idx].symbolizer;
    }

    beforeEach(function() {
        converter = BasiGX.util.SldOpenlayersConverter;
        TestUtil.disableLogging();
    });

    afterEach(function() {
        TestUtil.enableLogging();
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.SldOpenlayersConverter).to.not.be(undefined);
        });
        it('keeps the backwards compatible #setStaticJsonixReferences',
            function() {
                expect(converter.setStaticJsonixReferences()).to.be(undefined);
            }
        );
    });

    describe('Parsing and serializing', function() {
        describe('#toSldObject', function() {
            it('parses a valid SLD into an object', function() {
                var obj = converter.toSldObject(sld);
                expect(obj).to.be.an('object');
                expect(obj.value.namedLayerOrUserLayer).to.have.length(1);
            });
            it('returns null for invalid input', function() {
                expect(converter.toSldObject('<no-sld/>')).to.be(null);
                expect(converter.toSldObject('not even xml')).to.be(null);
            });
        });

        describe('#validateSldString', function() {
            it('returns true for a valid SLD', function() {
                expect(converter.validateSldString(sld)).to.be(true);
            });
            it('returns false for an invalid SLD', function() {
                expect(converter.validateSldString('<foo')).to.be(false);
            });
        });

        describe('#getSldNameFromSld', function() {
            it('returns the name of the first style', function() {
                var obj = converter.toSldObject(sld);
                expect(converter.getSldNameFromSld(obj)).to.be('my-style');
            });
        });

        describe('#toSldString', function() {
            it('serializes an SLD object lossless', function() {
                var obj = converter.toSldObject(sld);
                var str = converter.toSldString(obj);
                var reparsed = converter.toSldObject(str);
                expect(converter.toSldString(reparsed)).to.be(str);
                expect(converter.rulesFromSldObject(reparsed)).to.have.length(3);
            });
            it('removes the isDefault flag of the style', function() {
                var obj = converter.toSldObject(sld);
                var style = obj.value.namedLayerOrUserLayer[0]
                    .namedStyleOrUserStyle[0];
                style.isDefault = true;
                var str = converter.toSldString(obj);
                expect(style.isDefault).to.be(undefined);
                expect(str).to.not.contain('IsDefault');
            });
        });

        describe('#guessGeometryTypeFromSldString', function() {
            it('detects points', function() {
                expect(converter.guessGeometryTypeFromSldString(sld))
                    .to.be('Point');
            });
            it('detects polygons', function() {
                var polygonSld = wrapRules(polygonRule);
                expect(converter.guessGeometryTypeFromSldString(polygonSld))
                    .to.be('Polygon');
            });
            it('detects lines', function() {
                var lineSld = wrapRules(lineRule);
                expect(converter.guessGeometryTypeFromSldString(lineSld))
                    .to.be('Line');
            });
            it('returns undefined without symbolizer', function() {
                expect(converter.guessGeometryTypeFromSldString(wrapRules('')))
                    .to.be(undefined);
            });
        });

        describe('#rulesFromSldObject', function() {
            it('returns the rules of the first feature type style', function() {
                var rules = converter.rulesFromSldObject(
                    converter.toSldObject(sld)
                );
                expect(rules).to.have.length(3);
                expect(rules[0].name).to.be('point');
                expect(rules[2].name).to.be('polygon');
            });
            it('returns an empty object for incomplete input', function() {
                expect(converter.rulesFromSldObject(null)).to.eql({});
                expect(converter.rulesFromSldObject({value: {}})).to.eql({});
                expect(converter.rulesFromSldObject({
                    value: {namedLayerOrUserLayer: [{}]}
                })).to.eql({});
            });
        });

        describe('#setRulesOfSldObject', function() {
            it('replaces the rules', function() {
                var obj = converter.toSldObject(sld);
                var rules = converter.rulesFromSldObject(obj);
                var got = converter.setRulesOfSldObject(obj, [rules[1]]);
                expect(got).to.be(obj);
                var newRules = converter.rulesFromSldObject(obj);
                expect(newRules).to.have.length(1);
                expect(newRules[0].name).to.be('line');
            });
        });

        describe('#prettifySld', function() {
            it('puts every element on its own indented line', function() {
                var got = converter.prettifySld(
                    '<sld:Rule><sld:Fill><sld:Name>x</sld:Name></sld:Fill>' +
                    '</sld:Rule>'
                );
                expect(got).to.be(
                    '<sld:Rule>\r\n' +
                    '    <sld:Fill>\r\n' +
                    '        <sld:Name>x</sld:Name>\r\n' +
                    '    </sld:Fill>\r\n' +
                    '</sld:Rule>\r\n'
                );
            });
            it('does not indent self-closing elements', function() {
                var got = converter.prettifySld(
                    '<sld:Graphic><sld:Mark/><sld:Size/></sld:Graphic>'
                );
                expect(got).to.be(
                    '<sld:Graphic>\r\n' +
                    '    <sld:Mark/>\r\n' +
                    '    <sld:Size/>\r\n' +
                    '</sld:Graphic>\r\n'
                );
            });
        });
    });

    describe('Filters', function() {
        var polygonFilter;

        beforeEach(function() {
            var rules = converter.rulesFromSldObject(
                converter.toSldObject(sld)
            );
            polygonFilter = rules[2].filter;
        });

        describe('#isLogicalFilter / #isSpatialFilter / #isComparisonFilter',
            function() {
                it('detect the type of a filter', function() {
                    expect(converter.isComparisonFilter(polygonFilter))
                        .to.be(true);
                    expect(converter.isLogicalFilter(polygonFilter))
                        .to.be(false);
                    expect(converter.isSpatialFilter(polygonFilter))
                        .to.be(false);
                    expect(converter.isLogicalFilter({logicOps: {}}))
                        .to.be(true);
                    expect(converter.isSpatialFilter({spatialOps: {}}))
                        .to.be(true);
                });
            }
        );

        describe('#getPropertyNameFromFilter', function() {
            it('reads the property of a parsed filter', function() {
                expect(converter.getPropertyNameFromFilter(polygonFilter))
                    .to.be('type');
            });
        });

        describe('#getLiteralValuesFromFilter', function() {
            it('reads the literal of a parsed filter', function() {
                expect(converter.getLiteralValuesFromFilter(polygonFilter))
                    .to.eql(['forest']);
            });
        });

        describe('#filterValuesToSldFilter', function() {
            var values = {
                attributeCombo: 'height',
                literalTextField: 'tall',
                literalNumberField1: 10,
                literalNumberField2: 20
            };

            /**
             * Creates a filter for the given operator.
             *
             * @param {String} operator The comparison operator.
             * @return {Object} The SLD filter.
             */
            function filterFor(operator) {
                return converter.filterValuesToSldFilter(
                    Ext.apply({operatorCombo: operator}, values)
                );
            }

            it('creates binary comparison filters', function() {
                Ext.each(['PropertyIsEqualTo', 'PropertyIsNotEqualTo'],
                    function(op) {
                        var filter = filterFor(op);
                        expect(converter.isComparisonFilter(filter)).to.be(true);
                        expect(filter.comparisonOps.name.localPart).to.be(op);
                        expect(converter.getPropertyNameFromFilter(filter))
                            .to.be('height');
                        expect(converter.getLiteralValuesFromFilter(filter))
                            .to.eql(['tall']);
                    }
                );
            });
            it('uses the second number for less / greater than', function() {
                Ext.each([
                    'PropertyIsLessThan',
                    'PropertyIsLessThanOrEqualTo',
                    'PropertyIsGreaterThan',
                    'PropertyIsGreaterThanOrEqualTo'
                ], function(op) {
                    var filter = filterFor(op);
                    expect(converter.getPropertyNameFromFilter(filter))
                        .to.be('height');
                    expect(converter.getLiteralValuesFromFilter(filter))
                        .to.eql(['20']);
                });
            });
            it('creates between filters', function() {
                var filter = filterFor('PropertyIsBetween');
                expect(filter.comparisonOps.value.TYPE_NAME)
                    .to.be('Filter_1_0_0.PropertyIsBetweenType');
                expect(converter.getPropertyNameFromFilter(filter))
                    .to.be('height');
                expect(converter.getLiteralValuesFromFilter(filter))
                    .to.eql(['10', '20']);
            });
            it('creates like filters', function() {
                var filter = filterFor('PropertyIsLike');
                expect(filter.comparisonOps.value.wildCard).to.be('*');
                expect(converter.getPropertyNameFromFilter(filter))
                    .to.be('height');
                expect(converter.getLiteralValuesFromFilter(filter))
                    .to.eql(['tall']);
            });
            it('creates null filters', function() {
                var filter = filterFor('PropertyIsNull');
                expect(converter.getPropertyNameFromFilter(filter))
                    .to.be('fid');
                expect(converter.getLiteralValuesFromFilter(filter))
                    .to.be(null);
            });
            it('keeps the default structure for unknown operators', function() {
                var filter = filterFor('Unknown');
                expect(filter.comparisonOps.value.TYPE_NAME)
                    .to.be('Filter_1_0_0.BinaryComparisonOpType');
            });
            it('creates filters that can be serialized', function() {
                var obj = converter.toSldObject(sld);
                var rules = converter.rulesFromSldObject(obj);
                rules[2].filter = filterFor('PropertyIsBetween');
                var str = converter.toSldString(obj);
                expect(str).to.contain('PropertyIsBetween');
                expect(str).to.contain('LowerBoundary');
                expect(converter.validateSldString(str)).to.be(true);
            });
        });
    });

    describe('SLD to OpenLayers', function() {
        describe('#symbolTypeFromSymbolizer', function() {
            it('derives the type from the first symbolizer', function() {
                expect(converter.symbolTypeFromSymbolizer(
                    symbolizersOfRule(sld, 0))).to.be('Point');
                expect(converter.symbolTypeFromSymbolizer(
                    symbolizersOfRule(sld, 1)[0])).to.be('Line');
                expect(converter.symbolTypeFromSymbolizer(
                    symbolizersOfRule(sld, 2))).to.be('Polygon');
            });
            it('returns undefined for an empty array', function() {
                expect(converter.symbolTypeFromSymbolizer([])).to.be(undefined);
            });
        });

        describe('#getFirstCssParameterContentByName', function() {
            it('returns the content of the first matching parameter',
                function() {
                    var params = [
                        {name: 'a', content: ['1']},
                        {name: 'b', content: ['2']},
                        {name: 'b', content: ['3']}
                    ];
                    expect(converter.getFirstCssParameterContentByName(
                        params, 'b')).to.be('2');
                    expect(converter.getFirstCssParameterContentByName(
                        params, 'c')).to.be(undefined);
                }
            );
        });

        describe('#fillFromObj / #strokeFromObj', function() {
            it('return undefined without fill or stroke', function() {
                expect(converter.fillFromObj({})).to.be(undefined);
                expect(converter.strokeFromObj({})).to.be(undefined);
            });
            it('use defaults for missing parameters', function() {
                var stroke = converter.strokeFromObj({stroke: {}});
                expect(stroke).to.be.an(ol.style.Stroke);
                expect(stroke.getColor()).to.be('rgba(0,0,0,1)');
                expect(stroke.getWidth()).to.be(0);
                var fill = converter.fillFromObj({fill: {
                    cssParameter: [{name: 'fill', content: ['#ffffff']}]
                }});
                expect(fill.getColor()).to.be('rgba(255,255,255,1)');
            });
        });

        describe('#styleFromSymbolizers', function() {
            it('creates a circle style for a circle mark', function() {
                var styles = converter.styleFromSymbolizers(
                    symbolizersOfRule(sld, 0)
                );
                expect(styles).to.have.length(1);
                var image = styles[0].getImage();
                expect(image).to.be.an(ol.style.Circle);
                expect(image.getRadius()).to.be(8);
                expect(image.getFill().getColor()).to.be('rgba(255,0,0,0.5)');
                expect(image.getStroke().getColor()).to.be('rgba(0,0,255,1)');
                expect(image.getStroke().getWidth()).to.be('2');
            });
            it('accepts a single symbolizer', function() {
                var styles = converter.styleFromSymbolizers(
                    symbolizersOfRule(sld, 1)[0]
                );
                expect(styles).to.have.length(1);
            });
            it('creates a stroke style for lines', function() {
                var style = converter.styleFromSymbolizers(
                    symbolizersOfRule(sld, 1)
                )[0];
                expect(style.getImage()).to.not.be.ok();
                expect(style.getFill()).to.not.be.ok();
                expect(style.getStroke().getColor())
                    .to.be('rgba(0,255,0,0.25)');
                expect(style.getStroke().getWidth()).to.be('3');
            });
            it('creates fill and stroke for polygons', function() {
                var style = converter.styleFromSymbolizers(
                    symbolizersOfRule(sld, 2)
                )[0];
                expect(style.getFill().getColor()).to.be('rgba(255,255,0,1)');
                expect(style.getStroke().getColor()).to.be('rgba(0,0,0,1)');
            });
        });

        describe('#pointStyleFromSymbolizer', function() {
            /**
             * Converts the point symbolizer of a single mark rule.
             *
             * @param {String} wellKnownName The well known name of the mark.
             * @return {ol.style.Image} The image of the resulting style.
             */
            function imageForMark(wellKnownName) {
                var symbolizer = symbolizersOfRule(
                    wrapRules(markRule(wellKnownName)), 0
                )[0];
                return converter.pointStyleFromSymbolizer(symbolizer)
                    .getImage();
            }

            it('creates regular shapes for the well known names', function() {
                var expectedPoints = {
                    square: 4,
                    triangle: 3,
                    star: 5,
                    cross: 4,
                    x: 4
                };
                Ext.Object.each(expectedPoints, function(name, points) {
                    var image = imageForMark(name);
                    expect(image).to.be.an(ol.style.RegularShape);
                    expect(image.getPoints()).to.be(points);
                    expect(image.getRadius()).to.be(8);
                    expect(image.getFill().getColor())
                        .to.be('rgba(255,0,0,0.5)');
                });
            });
            it('uses an inner radius for star, cross and x', function() {
                Ext.each(['star', 'cross', 'x'], function(name) {
                    expect(imageForMark(name).getRadius2()).to.be(4);
                });
            });
            it('falls back to a default circle for unknown marks', function() {
                var image = imageForMark('ttf://Font#0x41');
                expect(image).to.be.an(ol.style.Circle);
                expect(image.getRadius()).to.be(10);
                expect(image.getFill().getColor()).to.be('#3399CC');
            });
            it('falls back to a default circle without a name', function() {
                var symbolizer = symbolizersOfRule(sld, 0)[0];
                delete symbolizer.value.graphic.externalGraphicOrMark[0]
                    .wellKnownName;
                var image = converter.pointStyleFromSymbolizer(symbolizer)
                    .getImage();
                expect(image.getRadius()).to.be(10);
            });
            it('creates an icon for an external graphic', function() {
                var graphicSld = wrapRules('<sld:Rule>' +
                    '<sld:PointSymbolizer>' +
                    '<sld:Graphic>' +
                    '<sld:ExternalGraphic>' +
                    '<sld:OnlineResource xlink:type="simple" ' +
                    'xlink:href="http://example.com/icon.png"/>' +
                    '<sld:Format>image/png</sld:Format>' +
                    '</sld:ExternalGraphic>' +
                    '<sld:Size>16</sld:Size>' +
                    '</sld:Graphic>' +
                    '</sld:PointSymbolizer>' +
                    '</sld:Rule>');
                var symbolizer = symbolizersOfRule(graphicSld, 0)[0];
                var image = converter.pointStyleFromSymbolizer(symbolizer)
                    .getImage();
                expect(image).to.be.an(ol.style.Icon);
                expect(image.getSrc()).to.be('http://example.com/icon.png');
                expect(image.getSize()).to.eql([16, 16]);
            });
        });

        describe('#onlineResourceFromGraphic', function() {
            it('returns the href of external graphics only', function() {
                expect(converter.onlineResourceFromGraphic({
                    TYPE_NAME: 'SLD_1_0_0.ExternalGraphic',
                    onlineResource: {href: 'http://example.com/a.png'}
                })).to.be('http://example.com/a.png');
                expect(converter.onlineResourceFromGraphic({
                    TYPE_NAME: 'SLD_1_0_0.Mark'
                })).to.be(undefined);
            });
        });

        describe('#styleFromSymbolizer for unsupported types', function() {
            it('returns undefined for text, raster and unknown types',
                function() {
                    Ext.each(['TextSymbolizer', 'RasterSymbolizer', 'Foo'],
                        function(localPart) {
                            var style = converter.styleFromSymbolizer({
                                name: {localPart: localPart}
                            });
                            expect(style).to.be(undefined);
                        }
                    );
                }
            );
        });
    });

    describe('OpenLayers to SLD', function() {
        var fill = new ol.style.Fill({color: 'rgba(255,0,0,0.5)'});
        var stroke = new ol.style.Stroke({
            color: 'rgba(0,0,255,1)',
            width: 2
        });

        describe('#olSymbolizerToSldSymbolizer', function() {
            it('converts circle styles to point symbolizers', function() {
                var olStyle = new ol.style.Style({
                    image: new ol.style.Circle({
                        radius: 6,
                        fill: fill,
                        stroke: stroke
                    })
                });
                var got = converter.olSymbolizerToSldSymbolizer(olStyle);
                expect(got.name.localPart).to.be('PointSymbolizer');
                var mark = got.value.graphic.externalGraphicOrMark[0];
                expect(mark.wellKnownName.content).to.eql(['circle']);
                expect(converter.getFirstCssParameterContentByName(
                    mark.fill.cssParameter, 'fill')).to.be('#ff0000');
                expect(converter.getFirstCssParameterContentByName(
                    mark.stroke.cssParameter, 'stroke-width')).to.be('2');
                expect(got.value.graphic.size.content).to.eql(['6']);
            });
            it('converts icon styles to external graphics', function() {
                var olStyle = new ol.style.Style({
                    image: new ol.style.Icon({
                        src: 'http://example.com/icon.png',
                        size: [24, 32]
                    })
                });
                var got = converter.olSymbolizerToSldSymbolizer(olStyle);
                var graphic = got.value.graphic.externalGraphicOrMark[0];
                expect(graphic.onlineResource.href)
                    .to.be('http://example.com/icon.png');
                expect(got.value.graphic.size.content).to.eql(['32']);
            });
            it('converts fill styles to polygon symbolizers', function() {
                var olStyle = new ol.style.Style({
                    fill: fill,
                    stroke: stroke
                });
                var got = converter.olSymbolizerToSldSymbolizer(olStyle);
                expect(got.name.localPart).to.be('PolygonSymbolizer');
                expect(converter.getFirstCssParameterContentByName(
                    got.value.fill.cssParameter, 'fill')).to.be('#ff0000');
            });
            it('converts stroke styles to line symbolizers', function() {
                var olStyle = new ol.style.Style({stroke: stroke});
                var got = converter.olSymbolizerToSldSymbolizer(olStyle);
                expect(got.name.localPart).to.be('LineSymbolizer');
                expect(converter.getFirstCssParameterContentByName(
                    got.value.stroke.cssParameter, 'stroke')).to.be('#0000ff');
            });
            it('returns undefined for empty styles', function() {
                var got = converter.olSymbolizerToSldSymbolizer(
                    new ol.style.Style()
                );
                expect(got).to.be(undefined);
            });
        });

        describe('Round trip', function() {
            it('keeps colors and widths of a polygon style', function() {
                var olStyle = new ol.style.Style({
                    fill: fill,
                    stroke: stroke
                });
                var sldSymbolizer = converter.olSymbolizerToSldSymbolizer(
                    olStyle
                );
                var back = converter.styleFromSymbolizer(sldSymbolizer);
                expect(back.getFill().getColor()).to.be('rgba(255,0,0,0.5)');
                expect(back.getStroke().getColor()).to.be('rgba(0,0,255,1)');
                expect(back.getStroke().getWidth()).to.be('2');
            });
            it('can be written into an SLD document', function() {
                var obj = converter.toSldObject(sld);
                var rules = converter.rulesFromSldObject(obj);
                rules[1].symbolizer = [converter.olSymbolizerToSldSymbolizer(
                    new ol.style.Style({stroke: stroke})
                )];
                var str = converter.toSldString(obj);
                expect(converter.validateSldString(str)).to.be(true);
                var styles = converter.styleFromSymbolizers(
                    symbolizersOfRule(str, 1)
                );
                expect(styles[0].getStroke().getColor())
                    .to.be('rgba(0,0,255,1)');
            });
        });
    });
});
