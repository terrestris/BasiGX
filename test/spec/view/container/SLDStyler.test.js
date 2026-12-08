Ext.Loader.syncRequire(['BasiGX.view.container.SLDStyler']);

// This spec used to create an SLDStyler at load time and never destroyed it.
// Several other specs (e.g. LayerSlider, NominatimSearch, AddWms) silently
// rely on its preview map being found by BasiGX.util.Map.getMapComponent()
// (fallback `gx_map`). Until those specs set up their own map component, we
// keep providing such a global map component here, but not as an SLDStyler,
// as that would interfere with the global queries of the SLDStyler.
Ext.create('GeoExt.component.Map', {
    map: new ol.Map({
        view: new ol.View({center: [0, 0], zoom: 1})
    })
});

describe('BasiGX.view.container.SLDStyler', function() {

    /**
     * Wraps the passed rule(s) into a complete SLD document.
     *
     * @param {String} rules The `<sld:Rule>` elements.
     * @return {String} The SLD document.
     */
    function buildSld(rules) {
        return '<?xml version="1.0" encoding="UTF-8"?>' +
            '<sld:StyledLayerDescriptor xmlns="http://www.opengis.net/sld" ' +
            'xmlns:sld="http://www.opengis.net/sld" ' +
            'xmlns:ogc="http://www.opengis.net/ogc" ' +
            'xmlns:xlink="http://www.w3.org/1999/xlink" version="1.0.0">' +
            '<sld:NamedLayer><sld:Name>layer</sld:Name><sld:UserStyle>' +
            '<sld:Name>style</sld:Name><sld:FeatureTypeStyle>' +
            rules +
            '</sld:FeatureTypeStyle></sld:UserStyle></sld:NamedLayer>' +
            '</sld:StyledLayerDescriptor>';
    }

    /**
     * Returns an SLD CssParameter element.
     *
     * @param {String} name The name of the parameter.
     * @param {String} value The value of the parameter.
     * @return {String} The CssParameter element.
     */
    function css(name, value) {
        return '<sld:CssParameter name="' + name + '">' + value +
            '</sld:CssParameter>';
    }

    var polygonSld = buildSld(
        '<sld:Rule>' +
          '<sld:Name>rule1</sld:Name>' +
          '<sld:PolygonSymbolizer>' +
            '<sld:Fill>' +
              '<sld:GraphicFill>' +
                '<sld:Graphic>' +
                  '<sld:Mark>' +
                    '<sld:WellKnownName>ttf://DejaVu Sans#0xF1B2' +
                    '</sld:WellKnownName>' +
                    '<sld:Fill>' + css('fill', '#000000') + '</sld:Fill>' +
                    '<sld:Stroke>' + css('stroke', '#adadad') +
                    '</sld:Stroke>' +
                  '</sld:Mark>' +
                  '<sld:Size>53</sld:Size>' +
                  '<sld:Rotation>360.0</sld:Rotation>' +
                '</sld:Graphic>' +
              '</sld:GraphicFill>' +
              css('fill', '#000000') +
            '</sld:Fill>' +
            '<sld:Stroke>' + css('stroke', '#adadad') + '</sld:Stroke>' +
          '</sld:PolygonSymbolizer>' +
        '</sld:Rule>'
    );

    var pointSymbolizer =
        '<sld:PointSymbolizer><sld:Graphic><sld:Mark>' +
          '<sld:WellKnownName>circle</sld:WellKnownName>' +
          '<sld:Fill>' + css('fill', '#ff6600') +
            css('fill-opacity', '0.5') + '</sld:Fill>' +
          '<sld:Stroke>' + css('stroke', '#000000') +
            css('stroke-width', '2') + '</sld:Stroke>' +
        '</sld:Mark><sld:Size>8</sld:Size></sld:Graphic>' +
        '</sld:PointSymbolizer>';

    var pointSld = buildSld(
        '<sld:Rule><sld:Name>rule1</sld:Name>' + pointSymbolizer +
        '<sld:TextSymbolizer>' +
          '<sld:Label><ogc:PropertyName>name</ogc:PropertyName></sld:Label>' +
          '<sld:Font>' + css('font-family', 'Arial') +
            css('font-size', '14') + css('font-style', 'italic') +
            css('font-weight', 'bold') + '</sld:Font>' +
          '<sld:LabelPlacement><sld:PointPlacement>' +
            '<sld:AnchorPoint><sld:AnchorPointX>0.5</sld:AnchorPointX>' +
            '<sld:AnchorPointY>1</sld:AnchorPointY></sld:AnchorPoint>' +
            '<sld:Displacement><sld:DisplacementX>2</sld:DisplacementX>' +
            '<sld:DisplacementY>3</sld:DisplacementY></sld:Displacement>' +
            '<sld:Rotation>45</sld:Rotation>' +
          '</sld:PointPlacement></sld:LabelPlacement>' +
          '<sld:Fill>' + css('fill', '#112233') + '</sld:Fill>' +
        '</sld:TextSymbolizer>' +
        '</sld:Rule>'
    );

    var pointWithoutTextSld = buildSld(
        '<sld:Rule><sld:Name>rule1</sld:Name>' + pointSymbolizer +
        '</sld:Rule>'
    );

    var externalGraphicSld = buildSld(
        '<sld:Rule><sld:Name>rule1</sld:Name>' +
        '<sld:PointSymbolizer><sld:Graphic>' +
          '<sld:ExternalGraphic>' +
            '<sld:OnlineResource xlink:type="simple" ' +
            'xlink:href="http://example.com/img/1.png"/>' +
            '<sld:Format>image/png</sld:Format>' +
          '</sld:ExternalGraphic>' +
          '<sld:Opacity>0.8</sld:Opacity>' +
          '<sld:Size>20</sld:Size>' +
          '<sld:Rotation>45</sld:Rotation>' +
        '</sld:Graphic></sld:PointSymbolizer>' +
        '</sld:Rule>'
    );

    var lineSld = buildSld(
        '<sld:Rule><sld:Name>rule1</sld:Name>' +
        '<sld:LineSymbolizer><sld:Stroke>' + css('stroke', '#0000ff') +
          css('stroke-width', '3') + css('stroke-opacity', '0.5') +
        '</sld:Stroke></sld:LineSymbolizer>' +
        '<sld:TextSymbolizer>' +
          '<sld:Label><ogc:PropertyName>street</ogc:PropertyName>' +
          '</sld:Label>' +
          '<sld:Font>' + css('font-family', 'Arial') + '</sld:Font>' +
          '<sld:LabelPlacement><sld:LinePlacement>' +
            '<sld:PerpendicularOffset>5</sld:PerpendicularOffset>' +
          '</sld:LinePlacement></sld:LabelPlacement>' +
          '<sld:VendorOption name="followLine">true</sld:VendorOption>' +
        '</sld:TextSymbolizer>' +
        '</sld:Rule>'
    );

    var requestStub;
    var styler;
    var div;

    /**
     * Creates an SLD styler with test backend URLs.
     *
     * @param {Object} cfg Additional configuration for the styler.
     * @return {BasiGX.view.container.SLDStyler} The created styler.
     */
    function createStyler(cfg) {
        styler = Ext.create('BasiGX.view.container.SLDStyler', Ext.apply({
            backendUrls: {
                pictureList: {
                    url: 'rest/images',
                    method: 'GET'
                },
                pictureSrc: {
                    url: 'image/getThumbnail.action?id='
                },
                pictureUpload: {
                    url: 'image/upload.action?'
                },
                graphicDelete: {
                    url: 'rest/images/',
                    method: 'DELETE'
                },
                geoServerUrl: 'http://example.com/geoserver/ows',
                geoserverFontListUrl: 'resources/font-mockup/fonts.json',
                geoserverInstalledFontListUrl:
                    'resources/font-mockup/fonts.json',
                geoserverFontUrl: 'http://example.com/geoserver/font'
            },
            layer: 'namespace:layername',
            sld: polygonSld,
            ruleName: 'rule1',
            mode: 'polygon'
        }, cfg));
        return styler;
    }

    /**
     * Returns the rule with the given name of the SLD the styler created
     * from its current form values.
     *
     * @param {String} ruleName The name of the rule, defaults to `rule1`.
     * @return {Object} The Jsonix rule object.
     */
    function ruleFromForm(ruleName) {
        var sld = styler.getSldFromFormValues();
        var obj = BasiGX.util.SLD.toSldObject(sld);
        return BasiGX.util.SLD.getRuleByName(ruleName || 'rule1', obj);
    }

    /**
     * Returns the value of the first symbolizer of the given type in the
     * passed rule.
     *
     * @param {Object} rule The Jsonix rule object.
     * @param {String} type The local name of the symbolizer.
     * @return {Object} The symbolizer value or undefined.
     */
    function symbolizerOf(rule, type) {
        var found;
        Ext.each(rule.symbolizer, function(sym) {
            if (sym.name.localPart === type) {
                found = sym.value;
                return false;
            }
        });
        return found;
    }

    /**
     * Returns the first content of the CssParameter with the given name.
     *
     * @param {Object} obj An object with a `cssParameter` array.
     * @param {String} name The name of the parameter.
     * @return {String} The content of the parameter.
     */
    function cssValue(obj, name) {
        var value;
        Ext.each(obj.cssParameter, function(param) {
            if (param.name === name) {
                value = param.content[0];
            }
        });
        return value;
    }

    /**
     * Returns the preview layer of the styler.
     *
     * @return {ol.layer.Tile} The WMS preview layer.
     */
    function previewLayer() {
        return styler.down('gx_component_map').map.getLayers().item(0);
    }

    beforeEach(function() {
        requestStub = sinon.stub(Ext.Ajax, 'request');
        div = TestUtil.setupTestDiv();
    });

    afterEach(function() {
        if (styler && !styler.destroyed) {
            styler.destroy();
        }
        styler = null;
        requestStub.restore();
        TestUtil.teardownTestDiv(div);
    });

    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.view.container.SLDStyler).to.not.be(undefined);
        });
        it('can be instantiated', function() {
            createStyler();
            expect(styler).to.be.a(BasiGX.view.container.SLDStyler);
        });
        it('does not build its items without an SLD', function() {
            var warnStub = sinon.stub(Ext.log, 'warn');
            var inst = Ext.create('BasiGX.view.container.SLDStyler');
            expect(warnStub.calledOnce).to.be(true);
            warnStub.restore();
            expect(inst.getSldObj()).to.be(null);
            expect(requestStub.called).to.be(false);
            inst.destroy();
        });
    });

    describe('polygon mode', function() {
        beforeEach(function() {
            createStyler();
        });

        it('handles geometry mode correctly', function() {
            var mode = styler.getMode();
            expect(mode).to.eql('polygon');
            var fieldsetName = styler.down('fieldset').name;
            expect(fieldsetName).to.eql('polygonstyle');
        });
        it('activates the graphic tab for ttf marks', function() {
            var graphicPanel = styler.down('panel[name=graphic]');
            expect(styler.down('tabpanel').getActiveTab()).to.be(graphicPanel);
            expect(graphicPanel.fontAndUniCode).to.be(
                'ttf://DejaVu Sans#0xF1B2');
        });
        it('generates SLD from form values', function() {
            var got = styler.getSldFromFormValues();
            expect(got).to.not.be(undefined);
            expect(got).to.contain('<sld');
            expect(styler.getSld()).to.be(got);
            expect(styler.getRule().name).to.be('rule1');
        });
        it('reflects form value changes in SLD', function() {
            var opacitySlider = styler.down('slider[name=graphic-opacity]');
            opacitySlider.setValue(40);
            var rotationSlider = styler.down('slider[name=graphic-rotation]');
            rotationSlider.setValue(90);
            var scaleSlider = styler.down('slider[name=graphic-scale]');
            scaleSlider.setValue(11);
            var strokeColor = styler.down('colorbutton[name=stroke]');
            strokeColor.setValue('#ff001100');

            var got = styler.getSldFromFormValues();
            var obj = BasiGX.util.SLD.toSldObject(got);
            var graphic = obj.value.namedLayerOrUserLayer[0]
                .namedStyleOrUserStyle[0].featureTypeStyle[0].rule[0]
                .symbolizer[0].value.fill.graphicFill.graphic;
            expect(graphic.opacity.content[0]).to.equal('0.4');
            expect(graphic.rotation.content[0]).to.equal('90');
            expect(graphic.size.content[0]).to.equal('11');
        });
        it('writes the symbol tab values if it is active', function() {
            var tabPanel = styler.down('tabpanel');
            tabPanel.setActiveTab(0);
            var symbolTab = tabPanel.getActiveTab();
            symbolTab.down('[name=stroke-width]').setValue(4);
            symbolTab.down('[name=fill]').setValue('00FF0080');
            var polygon = symbolizerOf(ruleFromForm(), 'PolygonSymbolizer');
            expect(polygon.fill.graphicFill).to.be(undefined);
            expect(cssValue(polygon.fill, 'fill').toLowerCase())
                .to.be('#00ff00');
            expect(cssValue(polygon.fill, 'fill-opacity')).to.be('0.5');
            expect(cssValue(polygon.stroke, 'stroke-width')).to.be('4');
        });
    });

    describe('point mode', function() {
        it('reads the point symbolizer into the form', function() {
            createStyler({mode: 'point', sld: pointWithoutTextSld});
            expect(styler.down('fieldset').name).to.be('pointstyle');
            expect(styler.down('numberfield[name=radius]').getValue())
                .to.be(8);
            var symbolTab = styler.down('tabpanel').getActiveTab();
            expect(symbolTab.down('[name=stroke-width]').getValue()).to.be(2);
            expect(symbolTab.down('colorbutton[name=fill]').getValue()
                .toLowerCase()).to.be('ff660080');
            expect(symbolTab.down('colorbutton[name=stroke]').getValue()
                .toLowerCase()).to.be('000000ff');
            expect(styler.down('fieldset[name=textsymbolizer]')).to.be(null);
        });

        it('writes the form values as point symbolizer', function() {
            createStyler({mode: 'point', sld: pointWithoutTextSld});
            styler.down('numberfield[name=radius]').setValue(12);
            var point = symbolizerOf(ruleFromForm(), 'PointSymbolizer');
            var mark = point.graphic.externalGraphicOrMark[0];
            expect(point.graphic.size.content[0]).to.be('12');
            expect(mark.wellKnownName.content[0]).to.be('circle');
            expect(cssValue(mark.fill, 'fill').toLowerCase()).to.be('#ff6600');
            expect(cssValue(mark.stroke, 'stroke-width')).to.be('2');
        });

        it('uses defaults for empty number fields', function() {
            createStyler({mode: 'point', sld: pointWithoutTextSld});
            styler.down('numberfield[name=radius]').setValue(null);
            styler.down('tabpanel').getActiveTab().down('[name=stroke-width]')
                .setValue(null);
            var point = symbolizerOf(ruleFromForm(), 'PointSymbolizer');
            var mark = point.graphic.externalGraphicOrMark[0];
            expect(point.graphic.size.content[0]).to.be(
                BasiGX.util.SLD.DEFAULT_POINT_RADIUS);
            expect(cssValue(mark.stroke, 'stroke-width')).to.be(
                BasiGX.util.SLD.DEFAULT_STROKE_WIDTH);
        });

        it('falls back to the first rule for unknown rule names', function() {
            createStyler({
                mode: 'point',
                sld: pointWithoutTextSld,
                ruleName: 'newRule'
            });
            expect(styler.down('numberfield[name=radius]').getValue())
                .to.be(8);
            var rule = ruleFromForm('newRule');
            expect(rule.name).to.be('newRule');
            expect(symbolizerOf(rule, 'PointSymbolizer')).to.be.ok();
        });

        it('reads an external graphic into the graphic tab', function() {
            createStyler({mode: 'point', sld: externalGraphicSld});
            var graphicPanel = styler.down('panel[name=graphic]');
            expect(styler.down('tabpanel').getActiveTab()).to.be(graphicPanel);
            expect(graphicPanel.externalGraphicSrc).to.be(
                'http://example.com/img/1.png');
            expect(graphicPanel.down('[name=graphic-opacity]').getValue())
                .to.be(80);
            expect(graphicPanel.down('[name=graphic-scale]').getValue())
                .to.be(20);
            expect(graphicPanel.down('[name=graphic-rotation]').getValue())
                .to.be(45);
            expect(graphicPanel.down('[name=stroke-width]').isDisabled())
                .to.be(true);
        });

        it('writes the external graphic as point symbolizer', function() {
            createStyler({mode: 'point', sld: externalGraphicSld});
            var point = symbolizerOf(ruleFromForm(), 'PointSymbolizer');
            var ext = point.graphic.externalGraphicOrMark[0];
            expect(ext.onlineResource.href).to.be(
                'http://example.com/img/1.png');
            expect(point.graphic.opacity.content[0]).to.be('0.8');
            expect(point.graphic.size.content[0]).to.be('20');
            expect(point.graphic.rotation.content[0]).to.be('45');
        });

        it('replaces the host of graphics with an internal url', function() {
            createStyler({mode: 'point', sld: externalGraphicSld});
            styler.config.backendUrls.internalUrl = 'http://internal/';
            var point = symbolizerOf(ruleFromForm(), 'PointSymbolizer');
            var ext = point.graphic.externalGraphicOrMark[0];
            expect(ext.onlineResource.href).to.be(
                'http://internal/img/1.png');
        });
    });

    describe('text symbolizer', function() {
        it('reads an existing text symbolizer of a point', function() {
            createStyler({
                mode: 'point',
                sld: pointSld,
                useTextSymbolizer: true,
                renderTo: div
            });
            var textFs = styler.down('fieldset[name=textsymbolizer]');
            expect(textFs.checkboxCmp.checked).to.be(true);
            expect(textFs.down('[name=labelattribute]').getValue())
                .to.be('name');
            expect(textFs.down('[name=fontfamily]').getValue()).to.be('Arial');
            expect(textFs.down('[name=fontsize]').getValue()).to.be(14);
            expect(textFs.down('[name=fontstyle]').getValue()).to.be('italic');
            expect(textFs.down('[name=fontweight]').getValue()).to.be('bold');
            expect(textFs.down('colorbutton[name=fill]').getValue()
                .toLowerCase()).to.be('112233ff');
            expect(textFs.down('[name=labelanchorpointx]').getValue())
                .to.be(0.5);
            expect(textFs.down('[name=labelanchorpointy]').getValue())
                .to.be(1);
            expect(textFs.down('[name=labeldisplacementx]').getValue())
                .to.be(2);
            expect(textFs.down('[name=labeldisplacementy]').getValue())
                .to.be(3);
            expect(textFs.down('[name=labelrotation]').getValue()).to.be(45);
        });

        it('writes the text symbolizer with a point placement', function() {
            createStyler({
                mode: 'point',
                sld: pointSld,
                useTextSymbolizer: true,
                renderTo: div
            });
            var textFs = styler.down('fieldset[name=textsymbolizer]');
            textFs.down('[name=fontsize]').setValue(20);
            textFs.down('[name=labelrotation]').setValue(90);
            var text = symbolizerOf(ruleFromForm(), 'TextSymbolizer');
            expect(cssValue(text.font, 'font-family')).to.be('Arial');
            expect(cssValue(text.font, 'font-size')).to.be('20');
            expect(cssValue(text.font, 'font-weight')).to.be('bold');
            expect(cssValue(text.fill, 'fill').toLowerCase()).to.be('#112233');
            var placement = text.labelPlacement.pointPlacement;
            expect(placement.anchorPoint.anchorPointX.content[0]).to.be('0.5');
            expect(placement.displacement.displacementY.content[0])
                .to.be('3');
            expect(placement.rotation.content[0]).to.be('90');
            expect(text.label.content[0].value.content[0]).to.be('name');
        });

        it('removes the text symbolizer if unchecked', function() {
            createStyler({
                mode: 'point',
                sld: pointSld,
                useTextSymbolizer: true,
                renderTo: div
            });
            var textFs = styler.down('fieldset[name=textsymbolizer]');
            textFs.checkboxCmp.setValue(false);
            var rule = ruleFromForm();
            expect(symbolizerOf(rule, 'TextSymbolizer')).to.be(undefined);
            expect(symbolizerOf(rule, 'PointSymbolizer')).to.be.ok();
        });

        it('uses defaults without an existing text symbolizer', function() {
            createStyler({
                mode: 'point',
                sld: pointWithoutTextSld,
                useTextSymbolizer: true,
                renderTo: div
            });
            var textFs = styler.down('fieldset[name=textsymbolizer]');
            expect(textFs.checkboxCmp.checked).to.be(false);
            expect(textFs.down('[name=fontfamily]').getValue()).to.be(
                BasiGX.util.SLD.DEFAULT_FONT_FAMILY);
            expect(textFs.down('[name=labelattribute]').getValue()).to.be(
                BasiGX.util.SLD.DEFAULT_LABEL_ATTRIBUTE);
        });

        it('reads the installed fonts of the GeoServer', function() {
            createStyler({
                mode: 'point',
                sld: pointWithoutTextSld,
                useTextSymbolizer: true
            });
            var store = styler.down('combo[name=fontfamily]').getStore();
            expect(store.getProxy().getUrl()).to.be(
                'resources/font-mockup/fonts.json');
            store.loadRawData({fonts: ['Arial', 'DejaVu Sans']});
            expect(store.getCount()).to.be(2);
            expect(store.getAt(0).get('name')).to.be('Arial');
        });

        it('reads and writes a line placement', function() {
            createStyler({
                mode: 'line',
                sld: lineSld,
                useTextSymbolizer: true,
                renderTo: div
            });
            var textFs = styler.down('fieldset[name=textsymbolizer]');
            expect(textFs.down('[name=perpendicularoffset]').getValue())
                .to.be(5);
            expect(textFs.down('[name=followlinelabel]').getValue())
                .to.be(true);
            expect(textFs.down('[name=labelanchorpointx]')).to.be(null);

            textFs.down('[name=perpendicularoffset]').setValue(-3);
            var rule = ruleFromForm();
            var text = symbolizerOf(rule, 'TextSymbolizer');
            expect(text.labelPlacement.linePlacement.perpendicularOffset
                .content[0]).to.be('-3');
            expect(text.vendorOption[0].name).to.be('followLine');
            expect(text.vendorOption[0].value).to.be('true');
            expect(text.label.content[0].value.content[0]).to.be('street');
        });

        // KNOWN BUG: getSldFromFormValues calls `getValue().toString()` on
        // the text number fields, which throws for an emptied field (null).
        it.skip('does not throw for an empty font size', function() {
            createStyler({
                mode: 'point',
                sld: pointSld,
                useTextSymbolizer: true,
                renderTo: div
            });
            var textFs = styler.down('fieldset[name=textsymbolizer]');
            textFs.down('[name=fontsize]').setValue(null);
            var text = symbolizerOf(ruleFromForm(), 'TextSymbolizer');
            expect(cssValue(text.font, 'font-size')).to.be(
                BasiGX.util.SLD.DEFAULT_FONTSIZE);
        });
    });

    describe('line mode', function() {
        it('reads and writes the line symbolizer', function() {
            createStyler({mode: 'line', sld: lineSld});
            var fs = styler.down('fieldset[name=linestyle]');
            expect(fs.down('[name=stroke-width]').getValue()).to.be(3);
            expect(fs.down('colorbutton[name=stroke]').getValue()
                .toLowerCase()).to.be('0000ff80');
            fs.down('[name=stroke-width]').setValue(6);
            var line = symbolizerOf(ruleFromForm(), 'LineSymbolizer');
            expect(cssValue(line.stroke, 'stroke-width')).to.be('6');
            expect(cssValue(line.stroke, 'stroke').toLowerCase())
                .to.be('#0000ff');
            expect(cssValue(line.stroke, 'stroke-opacity')).to.be('0.5');
        });

        it('falls back to the first rule for unknown rule names', function() {
            createStyler({mode: 'line', sld: lineSld, ruleName: 'other',
                useTextSymbolizer: true});
            var fs = styler.down('fieldset[name=linestyle]');
            expect(fs.down('[name=stroke-width]').getValue()).to.be(3);
            var textFs = styler.down('fieldset[name=textsymbolizer]');
            expect(textFs.down('[name=perpendicularoffset]').getValue())
                .to.be(5);
        });
    });

    describe('getSldFromFormValues', function() {
        it('returns an empty string without a form', function() {
            createStyler();
            styler.down('fieldset[name=polygonstyle]').destroy();
            expect(styler.getSldFromFormValues()).to.be('');
        });

        // KNOWN BUG: the form fieldset is looked up with a global
        // ComponentQuery, so a second styler of the same mode reads the
        // form values of the first one.
        it.skip('uses its own form when several stylers exist', function() {
            var first = createStyler({mode: 'line', sld: lineSld});
            var second = createStyler({mode: 'line', sld: lineSld});
            second.down('[name=stroke-width]').setValue(9);
            var sld = second.getSldFromFormValues();
            first.destroy();
            var rule = BasiGX.util.SLD.getRuleByName('rule1',
                BasiGX.util.SLD.toSldObject(sld));
            var line = symbolizerOf(rule, 'LineSymbolizer');
            expect(cssValue(line.stroke, 'stroke-width')).to.be('9');
        });
    });

    describe('preview', function() {
        it('passes the current SLD to the preview layer', function() {
            createStyler({mode: 'line', sld: lineSld});
            styler.down('[name=stroke-width]').setValue(7);
            var params = previewLayer().getSource().getParams();
            expect(params.LAYERS).to.be('namespace:layername');
            expect(params.RULE).to.be('rule1');
            expect(params.SLD_BODY).to.be(styler.getSld());
            expect(params.SLD_BODY).to.contain('>7<');
        });

        it('requests a feature for the preview only once', function() {
            createStyler({mode: 'line', sld: lineSld});
            styler.updateSLDPreview();
            var wfsCalls = requestStub.getCalls().filter(function(call) {
                return call.args[0].params &&
                    call.args[0].params.request === 'GetFeature';
            });
            expect(wfsCalls.length).to.be(1);
            var opts = wfsCalls[0].args[0];
            expect(opts.url).to.be('http://example.com/geoserver/ows');
            expect(opts.params.typeName).to.be('namespace:layername');
            expect(opts.params.maxFeatures).to.be(1);
        });

        describe('feature for preview', function() {
            var errorStub;
            var opts;

            beforeEach(function() {
                errorStub = sinon.stub(Ext.log, 'error');
                createStyler({mode: 'line', sld: lineSld});
                opts = requestStub.firstCall.args[0];
            });

            afterEach(function() {
                errorStub.restore();
            });

            it('fills the attribute store and zooms to the feature',
                function() {
                    var map = styler.down('gx_component_map').map;
                    opts.success.call(opts.scope, {responseText: Ext.encode({
                        type: 'FeatureCollection',
                        crs: {properties: {
                            name: 'urn:ogc:def:crs:EPSG::4326'
                        }},
                        features: [{
                            type: 'Feature',
                            geometry: {
                                type: 'LineString',
                                coordinates: [[7, 50], [8, 51]]
                            },
                            properties: {street: 'Main', lanes: 2}
                        }]
                    })});
                    var store = styler.getAttributeStore();
                    expect(store.getCount()).to.be(2);
                    expect(store.findRecord('name', 'street').get('value'))
                        .to.be('Main');
                    var view = map.getView();
                    expect(view.getProjection().getCode()).to.be('EPSG:4326');
                    var center = view.getCenter();
                    expect(center[0]).to.be.within(7, 8);
                    expect(center[1]).to.be.within(50, 51);
                    expect(errorStub.called).to.be(false);
                });

            it('logs an error for features without EPSG code', function() {
                opts.success.call(opts.scope, {responseText: Ext.encode({
                    crs: {properties: {name: 'CRS84'}},
                    features: [{
                        type: 'Feature',
                        geometry: {type: 'Point', coordinates: [7, 50]},
                        properties: {}
                    }]
                })});
                expect(errorStub.calledOnce).to.be(true);
            });

            it('ignores responses without features', function() {
                opts.success.call(opts.scope, {responseText: Ext.encode({
                    features: []
                })});
                expect(errorStub.called).to.be(false);
            });

            it('logs an error for invalid responses', function() {
                opts.success.call(opts.scope, {responseText: '<xml/>'});
                expect(errorStub.calledOnce).to.be(true);
            });

            it('logs an error on failure', function() {
                opts.failure();
                expect(errorStub.calledOnce).to.be(true);
            });
        });

        describe('tile loading', function() {
            var tileLoadFunction;
            var img;
            var tile;

            beforeEach(function() {
                createStyler({mode: 'line', sld: lineSld});
                tileLoadFunction = previewLayer().getSource()
                    .getTileLoadFunction();
                img = document.createElement('img');
                tile = {
                    getImage: function() {
                        return img;
                    }
                };
                requestStub.resetHistory();
            });

            it('loads tiles via POST', function() {
                tileLoadFunction(tile, 'http://example.com/geoserver/ows' +
                    '?SERVICE=WMS&LAYERS=namespace%3Alayername&' +
                    'SLD_BODY=%3Csld%3E');
                expect(requestStub.calledOnce).to.be(true);
                var opts = requestStub.firstCall.args[0];
                expect(opts.method).to.be('POST');
                expect(opts.binary).to.be(true);
                expect(opts.url).to.be('http://example.com/geoserver/ows');
                expect(opts.params).to.eql({
                    SERVICE: 'WMS',
                    LAYERS: 'namespace:layername',
                    SLD_BODY: '<sld>'
                });
            });

            it('sets the response as blob url on the tile image', function() {
                var urlStub = sinon.stub(window.URL, 'createObjectURL')
                    .returns('blob:tile');
                tileLoadFunction(tile, 'http://example.com/wms?A=1');
                var opts = requestStub.firstCall.args[0];
                opts.success.call(opts.scope, {responseBytes: null});
                expect(urlStub.called).to.be(false);
                opts.success.call(opts.scope, {
                    responseBytes: new Uint8Array([1, 2])
                });
                expect(urlStub.calledOnce).to.be(true);
                urlStub.restore();
                expect(img.src).to.be('blob:tile');
            });
        });
    });

    describe('graphic and font chooser', function() {
        var loadStub;
        var urlStub;
        var toastStub;

        /**
         * Returns the visible window with the given title.
         *
         * @param {String} title The title of the window.
         * @return {Ext.window.Window[]} The windows with the given title.
         */
        function windowsWithTitle(title) {
            return Ext.ComponentQuery.query('window').filter(function(w) {
                return w.getTitle() === title && !w.destroyed;
            });
        }

        beforeEach(function() {
            loadStub = sinon.stub(Ext.data.Store.prototype, 'load');
            urlStub = sinon.stub(BasiGX.util.Url, 'getWebProjectBaseUrl')
                .returns('http://example.com/app/');
            toastStub = sinon.stub(Ext, 'toast');
        });

        afterEach(function() {
            Ext.each(windowsWithTitle('Graphic Pool'), function(w) {
                w.destroy();
            });
            Ext.each(windowsWithTitle('Font symbol pool'), function(w) {
                w.destroy();
            });
            toastStub.restore();
            urlStub.restore();
            loadStub.restore();
        });

        it('applies a chosen picture to a point style', function() {
            createStyler({mode: 'point', sld: pointWithoutTextSld});
            styler.onChooseGraphicClick();
            var win = windowsWithTitle('Graphic Pool')[0];
            expect(win.isVisible()).to.be(true);
            var pool = win.down('basigx-panel-graphicpool');
            pool.getOkClickCallbackFn()(Ext.create('Ext.data.Model', {id: 5}));
            var graphicPanel = styler.down('panel[name=graphic]');
            expect(graphicPanel.externalGraphicSrc).to.be(
                'http://example.com/app/image/getThumbnail.action?id=5');
            expect(graphicPanel.fontAndUniCode).to.be(null);
            expect(graphicPanel.down('[name=graphic-opacity]').isDisabled())
                .to.be(false);
            expect(graphicPanel.down('[name=fill]').isDisabled()).to.be(true);
            expect(graphicPanel.down('[name=stroke-width]').isDisabled())
                .to.be(true);
        });

        it('applies a chosen picture to a polygon style', function() {
            createStyler();
            styler.onChooseGraphicClick();
            var pool = windowsWithTitle('Graphic Pool')[0]
                .down('basigx-panel-graphicpool');
            pool.getOkClickCallbackFn()(Ext.create('Ext.data.Model', {id: 6}));
            var graphicPanel = styler.down('panel[name=graphic]');
            expect(graphicPanel.down('[name=graphic-rotation]').isDisabled())
                .to.be(true);
            var polygon = symbolizerOf(ruleFromForm(), 'PolygonSymbolizer');
            var ext = polygon.fill.graphicFill.graphic.externalGraphicOrMark[0];
            expect(ext.onlineResource.href).to.contain('id=6');
        });

        it('shows a toast when a picture was deleted', function() {
            createStyler();
            styler.onChooseGraphicClick();
            var pool = windowsWithTitle('Graphic Pool')[0]
                .down('basigx-panel-graphicpool');
            pool.getDeleteClickCallbackFn()();
            expect(toastStub.calledOnce).to.be(true);
        });

        it('opens a single font symbol pool window', function() {
            createStyler({mode: 'point', sld: pointWithoutTextSld});
            styler.onChooseFontClick();
            styler.onChooseFontClick();
            var wins = windowsWithTitle('Font symbol pool');
            expect(wins.length).to.be(1);
            var pool = wins[0].down('basigx-panel-fontsymbolpool');
            expect(pool.getGeoserverFontUrl()).to.be(
                'http://example.com/geoserver/font');
            expect(pool.getUseCsrfToken()).to.be(true);
        });

        it('applies a chosen glyph to a point style', function() {
            createStyler({mode: 'point', sld: externalGraphicSld});
            styler.onChooseFontClick();
            var pool = windowsWithTitle('Font symbol pool')[0]
                .down('basigx-panel-fontsymbolpool');
            pool.getOnGlyphSelected()('ttf://Arial#0x0041');
            var graphicPanel = styler.down('panel[name=graphic]');
            expect(graphicPanel.fontAndUniCode).to.be('ttf://Arial#0x0041');
            expect(graphicPanel.externalGraphicSrc).to.be(null);
            expect(graphicPanel.down('[name=graphic-opacity]').isDisabled())
                .to.be(true);
            expect(graphicPanel.down('[name=fill]').isDisabled()).to.be(false);
            expect(graphicPanel.down('[name=stroke-width]').getValue())
                .to.be(1);
            var point = symbolizerOf(ruleFromForm(), 'PointSymbolizer');
            expect(point.graphic.externalGraphicOrMark[0].wellKnownName
                .content[0]).to.be('ttf://Arial#0x0041');
        });

        it('applies a chosen glyph to a polygon style', function() {
            createStyler();
            var graphicPanel = styler.down('panel[name=graphic]');
            graphicPanel.down('[name=graphic-rotation]').setDisabled(true);
            styler.onChooseFontClick();
            var pool = windowsWithTitle('Font symbol pool')[0]
                .down('basigx-panel-fontsymbolpool');
            pool.getOnGlyphSelected()('ttf://Arial#0x0042');
            expect(graphicPanel.down('[name=graphic-rotation]').isDisabled())
                .to.be(false);
            expect(graphicPanel.fontAndUniCode).to.be('ttf://Arial#0x0042');
        });
    });
});
