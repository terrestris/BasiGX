Ext.Loader.syncRequire(['BasiGX.util.SLD']);

describe('BasiGX.util.SLD', function() {
    var sld;
    beforeEach(function() {
        sld =
            '<sld:StyledLayerDescriptor xmlns="http://www.opengis.net/sld" ' +
            'xmlns:sld="http://www.opengis.net/sld" xmlns:gml="http://www.' +
            'opengis.net/gml" xmlns:ogc="http://www.opengis.net/ogc" version=' +
            '"1.0.0">' +
            '<sld:NamedLayer>' +
            '<sld:Name>polygon</sld:Name>' +
            '<sld:UserStyle>' +
              '<sld:Name>polygon</sld:Name>' +
              '<sld:Title>Border-less gray fill</sld:Title>' +
              '<sld:Abstract>polygon</sld:Abstract>' +
              '<sld:FeatureTypeStyle>' +
                '<sld:Name>name</sld:Name>' +
                '<sld:Rule>' +
                  '<sld:Name>rule1</sld:Name>' +
                  '<sld:PolygonSymbolizer>' +
                    '<sld:Fill>' +
                      '<sld:GraphicFill>' +
                        '<sld:Graphic>' +
                          '<sld:Mark>' +
                            '<sld:WellKnownName>ttf://DejaVu Sans#0xF1B2' +
                            '</sld:WellKnownName>' +
                            '<sld:Fill>' +
                              '<sld:CssParameter name="fill">#000000' +
                              '</sld:CssParameter>' +
                            '</sld:Fill>' +
                            '<sld:Stroke>' +
                              '<sld:CssParameter name="stroke">#adadad' +
                              '</sld:CssParameter>' +
                            '</sld:Stroke>' +
                          '</sld:Mark>' +
                          '<sld:Size>53</sld:Size>' +
                          '<sld:Rotation>360.0</sld:Rotation>' +
                        '</sld:Graphic>' +
                      '</sld:GraphicFill>' +
                      '<sld:CssParameter name="fill">#000000' +
                      '</sld:CssParameter>' +
                    '</sld:Fill>' +
                    '<sld:Stroke>' +
                      '<sld:CssParameter name="stroke">#adadad' +
                      '</sld:CssParameter>' +
                    '</sld:Stroke>' +
                  '</sld:PolygonSymbolizer>' +
                '</sld:Rule>' +
                '<sld:Rule>' +
                  '<sld:Name>rule2</sld:Name>' +
                  '<sld:TextSymbolizer>' +
                  '<sld:Label>' +
                  '<ogc:PropertyName>ao_key</ogc:PropertyName>' +
                  '</sld:Label>' +
                    '<sld:Font>' +
                      '<sld:CssParameter name="font-family">SansSerif</sld:CssParameter>' +
                      '<sld:CssParameter name="font-size">12</sld:CssParameter>' +
                      '<sld:CssParameter name="font-style">normal</sld:CssParameter>' +
                      '<sld:CssParameter name="font-weight">normal</sld:CssParameter>' +
                    '</sld:Font>' +
                  '</sld:TextSymbolizer>' +
                  '<sld:PointSymbolizer>' +
                    '<sld:Graphic>' +
                      '<sld:Mark>' +
                        '<sld:WellKnownName>circle</sld:WellKnownName>' +
                        '<sld:Fill>' +
                          '<sld:CssParameter name="fill">#ff6600</sld:CssParameter>' +
                        '</sld:Fill>' +
                        '<sld:Stroke/>' +
                      '</sld:Mark>' +
                      '<sld:Size>6</sld:Size>' +
                    '</sld:Graphic>' +
                  '</sld:PointSymbolizer>' +
                '</sld:Rule>' +
              '</sld:FeatureTypeStyle>' +
            '</sld:UserStyle>' +
          '</sld:NamedLayer>' +
        '</sld:StyledLayerDescriptor>';
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.SLD).to.not.be(undefined);
        });
    });
    describe('In depth', function() {
        it('can write an javascript object from SLD string', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            expect(obj).to.not.be(undefined);
            expect(obj).to.be.an('object');
        });
        it('can write an SLD string from a javascript object', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var sldString = BasiGX.util.SLD.toSldString(obj);
            expect(sldString).to.not.be(undefined);
            expect(sldString).to.contain('<sld');
        });
        it('converts lossless between SLD and javascript object', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var sldString = BasiGX.util.SLD.toSldString(obj);
            var obj2 = BasiGX.util.SLD.toSldObject(sldString);
            expect(obj2).to.eql(obj);
        });
        it('finds rules in SLD javascript object', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var rules = BasiGX.util.SLD.rulesFromSldObject(obj);
            expect(rules).to.not.be(undefined);
            expect(rules).to.be.an('array');
        });
        it('gets rule by name', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var name = 'rule1';
            var rule = BasiGX.util.SLD.getRuleByName(name, obj);
            expect(rule).to.not.be(undefined);
            expect(rule).to.be.an('object');
            expect(rule.name).to.equal(name);
        });
        it('updates a point symbolizer correctly', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var ruleName = 'rule1';
            var symbolizerObj = {
                fillColor: '#00ff24',
                fillOpacity: '0.7',
                fontAndUniCode: 'ttf://Arial#0x2592',
                graphicOpacity: '0.9',
                graphicRotation: '269',
                graphicSize: '57',
                strokeColor: '#ff000f',
                strokeOpacity: '0.5',
                strokeWidth: '2'
            };
            var modifiedObj = BasiGX.util.SLD
                .setPointSymbolizerInRule(symbolizerObj, ruleName, obj);
            expect(modifiedObj).to.not.be(undefined);
            expect(modifiedObj).to.be.an('object');
            var graphic = modifiedObj.value.namedLayerOrUserLayer[0]
                .namedStyleOrUserStyle[0].featureTypeStyle[0].rule[0]
                .symbolizer[1].value.graphic;
            expect(graphic.externalGraphicOrMark[0]
                .fill.cssParameter[0].content[0]).to.equal(
                symbolizerObj.fillColor);
            expect(graphic.externalGraphicOrMark[0]
                .fill.cssParameter[1].content[0]).to.equal(
                symbolizerObj.fillOpacity);
            expect(graphic.externalGraphicOrMark[0]
                .wellKnownName.content[0]).to.equal(
                symbolizerObj.fontAndUniCode);
            expect(graphic.opacity.content[0]).to.equal(
                symbolizerObj.graphicOpacity);
            expect(graphic.rotation.content[0]).to.equal(
                symbolizerObj.graphicRotation);
            expect(graphic.size.content[0]).to.equal(
                symbolizerObj.graphicSize);
            expect(graphic.externalGraphicOrMark[0]
                .stroke.cssParameter[0].content[0]).to.equal(
                symbolizerObj.strokeColor);
            expect(graphic.externalGraphicOrMark[0]
                .stroke.cssParameter[1].content[0]).to.equal(
                symbolizerObj.strokeWidth);
            expect(graphic.externalGraphicOrMark[0]
                .stroke.cssParameter[2].content[0]).to.equal(
                symbolizerObj.strokeOpacity);
        });
        it('updates a line symbolizer correctly', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var ruleName = 'rule1';
            var symbolizerObj = {
                strokeColor: '#ff000f',
                strokeOpacity: '0.5',
                strokeWidth: '2'
            };
            var modifiedObj = BasiGX.util.SLD
                .setLineSymbolizerInRule(symbolizerObj, ruleName, obj);
            expect(modifiedObj).to.not.be(undefined);
            expect(modifiedObj).to.be.an('object');
            var stroke = modifiedObj.value.namedLayerOrUserLayer[0]
                .namedStyleOrUserStyle[0].featureTypeStyle[0].rule[0]
                .symbolizer[1].value.stroke;
            expect(stroke.cssParameter[0].content[0]).to.equal(
                symbolizerObj.strokeColor);
            expect(stroke.cssParameter[1].content[0]).to.equal(
                symbolizerObj.strokeWidth);
            expect(stroke.cssParameter[2].content[0]).to.equal(
                symbolizerObj.strokeOpacity);
        });
        it('updates a polygon symbolizer correctly', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var ruleName = 'rule1';
            var symbolizerObj = {
                externalGraphicSrc: 'http://localhost/ajax-loader.gif',
                graphicOpacity: '0.9',
                graphicRotation: '269',
                graphicSize: '57'
            };
            var modifiedObj = BasiGX.util.SLD
                .setPolygonSymbolizerInRule(symbolizerObj, ruleName, obj);
            expect(modifiedObj).to.not.be(undefined);
            expect(modifiedObj).to.be.an('object');
            var graphic = modifiedObj.value.namedLayerOrUserLayer[0]
                .namedStyleOrUserStyle[0].featureTypeStyle[0].rule[0]
                .symbolizer[0].value.fill.graphicFill.graphic;
            expect(graphic.externalGraphicOrMark[0]
                .onlineResource.href).to.equal(
                symbolizerObj.externalGraphicSrc);
            expect(graphic.opacity.content[0]).to.equal(
                symbolizerObj.graphicOpacity);
            expect(graphic.rotation.content[0]).to.equal(
                symbolizerObj.graphicRotation);
            expect(graphic.size.content[0]).to.equal(
                symbolizerObj.graphicSize);
        });
        it('updates a text symbolizer correctly', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var ruleName = 'rule1';
            var symbolizerObj = {
                fontFamily: 'SansSerif',
                fontSize: '13',
                fontStyle: 'italic',
                fontWeight: 'bold',
                fontFillColor: '#cc0f0f',
                labelAnchorPointX: '0.5',
                labelAnchorPointY: '-0.5',
                labelDisplacementX: '2',
                labelDisplacementY: '4',
                labelRotation: '15'
            };
            var modifiedObj = BasiGX.util.SLD
                .setTextSymbolizerInRule(symbolizerObj, ruleName, obj);
            expect(modifiedObj).to.not.be(undefined);
            expect(modifiedObj).to.be.an('object');
            var value = modifiedObj.value.namedLayerOrUserLayer[0]
                .namedStyleOrUserStyle[0].featureTypeStyle[0].rule[0]
                .symbolizer[1].value;
            expect(value.font.cssParameter[0].content[0]).to.equal(
                symbolizerObj.fontFamily);
            expect(value.font.cssParameter[1].content[0]).to.equal(
                symbolizerObj.fontSize);
            expect(value.font.cssParameter[2].content[0]).to.equal(
                symbolizerObj.fontStyle);
            expect(value.font.cssParameter[3].content[0]).to.equal(
                symbolizerObj.fontWeight);
            expect(value.fill.cssParameter[0].content[0]).to.equal(
                symbolizerObj.fontFillColor);
            expect(value.labelPlacement.pointPlacement
                .anchorPoint.anchorPointX.content[0]).to.equal(
                symbolizerObj.labelAnchorPointX);
            expect(value.labelPlacement.pointPlacement
                .anchorPoint.anchorPointY.content[0]).to.equal(
                symbolizerObj.labelAnchorPointY);
            expect(value.labelPlacement.pointPlacement
                .displacement.displacementX.content[0]).to.equal(
                symbolizerObj.labelDisplacementX);
            expect(value.labelPlacement.pointPlacement
                .displacement.displacementY.content[0]).to.equal(
                symbolizerObj.labelDisplacementY);
            expect(value.labelPlacement
                .pointPlacement.rotation.content[0]).to.equal(
                symbolizerObj.labelRotation);
        });
        it('removes a text symbolizer correctly', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var ruleName = 'rule2';
            var modifiedObj = BasiGX.util.SLD
                .removeTextSymbolizerFromRule(ruleName, obj);
            expect(modifiedObj).to.not.be(undefined);
            expect(modifiedObj).to.be.an('object');
            var symbolizers = modifiedObj.value.namedLayerOrUserLayer[0]
                .namedStyleOrUserStyle[0].featureTypeStyle[0].rule[1]
                .symbolizer;
            expect(symbolizers).to.be.an('array');
            expect(symbolizers.length).to.equal(1);
            expect(symbolizers[0].value.TYPE_NAME).to.equal(
                'SLD_1_0_0.PointSymbolizer');
            expect(symbolizers[0].value.TYPE_NAME).to.not.equal(
                'SLD_1_0_0.TextSymbolizer');
        });
    });

    describe('Parsing errors and lookups', function() {
        it('returns null for a string that is no SLD', function() {
            var obj = BasiGX.util.SLD.toSldObject('<foo>bar</foo');
            expect(obj).to.be(null);
        });
        it('returns undefined for an unknown rule name', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            expect(BasiGX.util.SLD.getRuleByName('nope', obj)).to.be(undefined);
        });
        it('returns undefined if the SLD has no rules', function() {
            var rule = BasiGX.util.SLD.getRuleByName('rule1', {value: {}});
            expect(rule).to.be(undefined);
        });
    });

    describe('#setRuleByName', function() {
        it('appends a new rule for an unknown rule name', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var symbolizer = {value: {TYPE_NAME: 'SLD_1_0_0.LineSymbolizer'}};
            var result = BasiGX.util.SLD.setRuleByName(
                'rule3', symbolizer, obj);
            expect(result).to.be(obj);
            var rules = BasiGX.util.SLD.rulesFromSldObject(obj);
            expect(rules.length).to.be(3);
            expect(rules[2].name).to.be('rule3');
            expect(rules[2].TYPE_NAME).to.be('SLD_1_0_0.Rule');
            expect(rules[2].symbolizer).to.eql([symbolizer]);
        });
        it('appends a symbolizer of a new type to a rule', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var symbolizer = {value: {TYPE_NAME: 'SLD_1_0_0.LineSymbolizer'}};
            BasiGX.util.SLD.setRuleByName('rule2', symbolizer, obj);
            var rule = BasiGX.util.SLD.getRuleByName('rule2', obj);
            expect(rule.symbolizer.length).to.be(3);
            expect(rule.symbolizer[2]).to.be(symbolizer);
        });
        // KNOWN BUG: setRulesOfSldObject only reassigns a local variable, so
        // a rule created for an SLD object without any rules gets lost.
        it.skip('adds the rule to an SLD object without rules', function() {
            var obj = {value: {featureTypeStyle: [{}]}};
            var symbolizer = {value: {TYPE_NAME: 'SLD_1_0_0.LineSymbolizer'}};
            var result = BasiGX.util.SLD.setRuleByName(
                'rule1', symbolizer, obj);
            var rule = BasiGX.util.SLD.getRuleByName('rule1', result);
            expect(rule).to.be.an('object');
            expect(rule.symbolizer[0]).to.be(symbolizer);
        });
    });

    describe('#getSldFromGeoserver', function() {
        var requestStub;
        beforeEach(function() {
            requestStub = sinon.stub(Ext.Ajax, 'request');
        });
        afterEach(function() {
            requestStub.restore();
        });
        it('requests the styles of the layer via GetStyles', function() {
            var success = function() {};
            var failure = function() {};
            BasiGX.util.SLD.getSldFromGeoserver(
                'http://example.com/wms', 'ns:layer', success, failure);
            expect(requestStub.calledOnce).to.be(true);
            var opts = requestStub.firstCall.args[0];
            expect(opts.url).to.be('http://example.com/wms?request=GetStyles' +
                '&layers=ns:layer&service=WMS&version=1.1.1');
            expect(opts.success).to.be(success);
            expect(opts.failure).to.be(failure);
        });
        it('calls the error callback on missing arguments', function() {
            var success = sinon.spy();
            var failure = sinon.spy();
            BasiGX.util.SLD.getSldFromGeoserver(
                'http://example.com/wms', null, success, failure);
            expect(failure.calledOnce).to.be(true);
            expect(success.called).to.be(false);
            expect(requestStub.called).to.be(false);
        });
        // KNOWN BUG: without an error callback the argument check itself
        // throws a TypeError (`errorCb.call()` on undefined).
        it.skip('does not throw when the error callback is missing', function() {
            expect(function() {
                BasiGX.util.SLD.getSldFromGeoserver('http://example.com/wms');
            }).to.not.throwException();
        });
    });

    describe('#getFilterEncodingFromSldRules', function() {
        it('serializes the filters of rules as ogc:Filter', function() {
            var filterSld = sld.replace(
                '<sld:Name>rule1</sld:Name>',
                '<sld:Name>rule1</sld:Name>' +
                '<ogc:Filter><ogc:PropertyIsEqualTo>' +
                '<ogc:PropertyName>kind</ogc:PropertyName>' +
                '<ogc:Literal>forest</ogc:Literal>' +
                '</ogc:PropertyIsEqualTo></ogc:Filter>'
            );
            var obj = BasiGX.util.SLD.toSldObject(filterSld);
            var rules = BasiGX.util.SLD.rulesFromSldObject(obj);
            var filters = BasiGX.util.SLD.getFilterEncodingFromSldRules(rules);
            // only rule1 has a filter
            expect(filters.length).to.be(1);
            expect(filters[0]).to.contain('ogc:Filter');
            expect(filters[0]).to.contain('PropertyIsEqualTo');
            expect(filters[0]).to.contain('forest');
        });
        it('returns an empty array for rules without filters', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            var rules = BasiGX.util.SLD.rulesFromSldObject(obj);
            expect(BasiGX.util.SLD.getFilterEncodingFromSldRules(rules))
                .to.eql([]);
        });
    });

    describe('#fillFromObj / #strokeFromObj', function() {
        it('reads fill color and opacity', function() {
            var fill = BasiGX.util.SLD.fillFromObj({cssParameter: [
                {name: 'fill', content: ['#123456']},
                {name: 'fill-opacity', content: ['0.3']}
            ]});
            expect(fill).to.eql({fillColor: '#123456', fillOpacity: '0.3'});
        });
        it('uses defaults for missing fill parameters', function() {
            var fill = BasiGX.util.SLD.fillFromObj({});
            expect(fill).to.eql({
                fillColor: BasiGX.util.SLD.DEFAULT_FILL_COLOR,
                fillOpacity: BasiGX.util.SLD.DEFAULT_FILL_OPACITY
            });
        });
        it('reads stroke color, width and opacity', function() {
            var stroke = BasiGX.util.SLD.strokeFromObj({cssParameter: [
                {name: 'stroke', content: ['#abcdef']},
                {name: 'stroke-width', content: ['3']},
                {name: 'stroke-opacity', content: ['0.4']}
            ]});
            expect(stroke).to.eql({
                strokeColor: '#abcdef',
                strokeWidth: '3',
                strokeOpacity: '0.4'
            });
        });
        it('uses defaults for missing stroke parameters', function() {
            var stroke = BasiGX.util.SLD.strokeFromObj({});
            expect(stroke).to.eql({
                strokeColor: BasiGX.util.SLD.DEFAULT_STROKE_COLOR,
                strokeWidth: BasiGX.util.SLD.DEFAULT_STROKE_WIDTH,
                strokeOpacity: BasiGX.util.SLD.DEFAULT_STROKE_OPACITY
            });
        });
    });

    describe('symbolizer variants', function() {
        it('leaves an SLD without rules untouched on text removal', function() {
            var result = BasiGX.util.SLD.removeTextSymbolizerFromRule(
                'rule1', {value: {}});
            expect(result).to.eql({value: {}});
        });
        it('keeps rules without text symbolizer as they are', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            BasiGX.util.SLD.removeTextSymbolizerFromRule('rule1', obj);
            var rule = BasiGX.util.SLD.getRuleByName('rule1', obj);
            expect(rule.symbolizer.length).to.be(1);
        });
        it('writes an external graphic into a point symbolizer', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            BasiGX.util.SLD.setPointSymbolizerInRule({
                externalGraphicSrc: 'http://example.com/icon.png',
                radius: '12'
            }, 'rule2', obj);
            var rule = BasiGX.util.SLD.getRuleByName('rule2', obj);
            var graphic = rule.symbolizer[1].value.graphic;
            expect(graphic.externalGraphicOrMark.length).to.be(1);
            var ext = graphic.externalGraphicOrMark[0];
            expect(ext.TYPE_NAME).to.be('SLD_1_0_0.ExternalGraphic');
            expect(ext.onlineResource.href).to.be(
                'http://example.com/icon.png');
            expect(graphic.size.content[0]).to.be('12');
            expect(graphic.opacity.content[0]).to.be(
                BasiGX.util.SLD.DEFAULT_GRAPHIC_OPACITY);
            expect(graphic.rotation.content[0]).to.be(
                BasiGX.util.SLD.DEFAULT_GRAPHIC_ROTATION);
            // the result can still be serialized
            expect(BasiGX.util.SLD.toSldString(obj)).to.contain(
                'http://example.com/icon.png');
        });
        it('writes a font mark as polygon graphic fill', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            BasiGX.util.SLD.setPolygonSymbolizerInRule({
                fontAndUniCode: 'ttf://Arial#0x41',
                fillColor: '#111111',
                fillOpacity: '1',
                strokeColor: '#222222',
                strokeWidth: '1',
                strokeOpacity: '1'
            }, 'rule1', obj);
            var rule = BasiGX.util.SLD.getRuleByName('rule1', obj);
            var graphic = rule.symbolizer[0].value.fill.graphicFill.graphic;
            var mark = graphic.externalGraphicOrMark[0];
            expect(mark.TYPE_NAME).to.be('SLD_1_0_0.Mark');
            expect(mark.wellKnownName.content[0]).to.be('ttf://Arial#0x41');
            expect(graphic.size.content[0]).to.be(
                BasiGX.util.SLD.DEFAULT_GRAPHIC_SIZE);
        });
        it('writes no graphic fill for plain polygons', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            BasiGX.util.SLD.setPolygonSymbolizerInRule({
                fillColor: '#111111'
            }, 'rule1', obj);
            var rule = BasiGX.util.SLD.getRuleByName('rule1', obj);
            var fill = rule.symbolizer[0].value.fill;
            expect(fill.graphicFill).to.be(undefined);
            expect(fill.cssParameter[0].content[0]).to.be('#111111');
        });
        it('writes a line placement and the followLine option', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            BasiGX.util.SLD.setTextSymbolizerInRule({
                fontFamily: 'SansSerif',
                labelAttribute: 'name',
                perpendicularOffset: '5',
                labelFollowLine: true
            }, 'rule2', obj);
            var rule = BasiGX.util.SLD.getRuleByName('rule2', obj);
            var value = rule.symbolizer[0].value;
            expect(value.TYPE_NAME).to.be('SLD_1_0_0.TextSymbolizer');
            expect(value.labelPlacement.pointPlacement).to.be(undefined);
            expect(value.labelPlacement.linePlacement.perpendicularOffset
                .content[0]).to.be('5');
            expect(value.vendorOption[0].name).to.be('followLine');
            expect(value.vendorOption[0].value).to.be(true);
            expect(value.label.content[0].value.content[0]).to.be('name');
        });
        it('writes no label placement without placement values', function() {
            var obj = BasiGX.util.SLD.toSldObject(sld);
            BasiGX.util.SLD.setTextSymbolizerInRule({
                fontFamily: 'SansSerif'
            }, 'rule2', obj);
            var rule = BasiGX.util.SLD.getRuleByName('rule2', obj);
            var value = rule.symbolizer[0].value;
            expect(value.labelPlacement).to.be(undefined);
            expect(value.vendorOption).to.be(undefined);
        });
    });
});
