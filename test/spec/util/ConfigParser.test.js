Ext.Loader.syncRequire(['BasiGX.util.ConfigParser']);

describe('BasiGX.util.ConfigParser', function() {
    describe('Basics', function() {
        it('is defined', function() {
            expect(BasiGX.util.ConfigParser).to.not.be(undefined);
        });
    });
    describe('Usage of static Methods', function() {
        var div;
        var layer;
        var map;
        var appContext = {
            data: {
                merge: {
                    startCenter: [983487, 6998170],
                    startZoom: 13,
                    mapLayers: [
                        {
                            name: 'Hintergrundkarten',
                            type: 'Folder',
                            layers: [
                                {
                                    name: 'OSM WMS Grau',
                                    type: 'TileWMS',
                                    treeColor: 'rgba(41, 213, 4, 0.26)',
                                    url: 'http://ows.terrestris.de/osm-gray/' +
                                        'service?',
                                    layers: 'OSM-WMS',
                                    legendUrl: 'http://ows.terrestris.de/' +
                                        'osm-gray/service?SERVICE=WMS&VERSION' +
                                        '=1.3.0&REQUEST=GetMap&FORMAT=image' +
                                        '%2Fpng&TRANSPARENT=true&LAYERS=OSM' +
                                        '-WMS&TILED=true&WIDTH=256&HEIGHT=256' +
                                        '&CRS=EPSG%3A3857&STYLES=&BBOX=978393' +
                                        '.9620502554%2C7000408.798469583%2C98' +
                                        '3285.9318605067%2C7005300.768279834',
                                    topic: false
                                },
                                {
                                    name: 'OSM WMS Farbig',
                                    type: 'TileWMS',
                                    treeColor: 'rgba(41, 213, 4, 0.26)',
                                    url: 'http://ows.terrestris.de/osm/' +
                                        'service?',
                                    layers: 'OSM-WMS',
                                    legendUrl: 'http://ows.terrestris.de/osm/' +
                                        'service?SERVICE=WMS&VERSION=1.3.0&RE' +
                                        'QUEST=GetMap&FORMAT=image%2Fpng&TRAN' +
                                        'SPARENT=true&LAYERS=OSM-WMS&TILED=tr' +
                                        'ue&WIDTH=256&HEIGHT=256&CRS=EPSG%3A3' +
                                        '857&STYLES=&BBOX=978393.9620502554%2' +
                                        'C7000408.798469583%2C983285.93186050' +
                                        '67%2C7005300.768279834',
                                    topic: false,
                                    visibility: false
                                },
                                {
                                    name: 'Subfolder',
                                    type: 'Folder',
                                    layers: [
                                        {
                                            name: 'OSM WMS Farbig',
                                            type: 'TileWMS',
                                            treeColor: 'rgba(41, 213, 4, 0.26)',
                                            url: 'http://ows.terrestris.de/' +
                                                'osm/service?',
                                            layers: 'OSM-WMS',
                                            legendUrl: 'http://ows.terrestris' +
                                                '.de/osm/service?SERVICE=WMS&' +
                                                'VERSION=1.3.0&REQUEST=GetMap' +
                                                '&FORMAT=image%2Fpng&TRANSPAR' +
                                                'ENT=true&LAYERS=OSM-WMS&TILE' +
                                                'D=true&WIDTH=256&HEIGHT=256&' +
                                                'CRS=EPSG%3A3857&STYLES=&BBOX' +
                                                '=978393.9620502554%2C7000408' +
                                                '.798469583%2C983285.93186050' +
                                                '67%2C7005300.768279834',
                                            topic: false,
                                            visibility: false
                                        }
                                    ]
                                }
                            ]
                        },
                        {
                            name: 'OSM POIs',
                            type: 'Folder',
                            layers: [
                                {
                                    name: 'Tankstellen',
                                    type: 'WMS',
                                    treeColor: 'rgba(161, 177, 228, 0.53)',
                                    url: 'http://ows.terrestris.de/geoserver/' +
                                        'osm/wms?',
                                    legendHeight: 40,
                                    legendUrl: 'http://ows.terrestris.de/' +
                                        'geoserver/osm/wms?SERVICE=WMS&VERSIO' +
                                        'N=1.3.0&REQUEST=GetLegendGraphic&FOR' +
                                        'MAT=image%2Fpng&TRANSPARENT=true&LAY' +
                                        'ER=osm%3Aosm-fuel&HEIGHT=40&WIDTH=40',
                                    layers: 'osm:osm-fuel',
                                    topic: true,
                                    transparent: true,
                                    crossOrigin: 'Anonymous'
                                },
                                {
                                    name: 'Bushaltestellen',
                                    type: 'WMS',
                                    treeColor: 'rgba(161, 177, 228, 0.53)',
                                    url: 'http://ows.terrestris.de/' +
                                        'osm-haltestellen?',
                                    legendHeight: 30,
                                    legendUrl: 'http://ows.terrestris.de/osm-' +
                                        'haltestellen?SERVICE=WMS&VERSION=1.1' +
                                        '.0&REQUEST=GetLegendGraphic&FORMAT=i' +
                                        'mage%2Fpng&TRANSPARENT=true&LAYER=OS' +
                                        'M-Bushaltestellen&HEIGHT=40&WIDTH=40',
                                    layers: 'OSM-Bushaltestellen',
                                    topic: true,
                                    transparent: true,
                                    crossOrigin: 'Anonymous'
                                }
                            ]
                        }
                    ],
                    mapConfig: {
                        projection: 'EPSG:3857',
                        resolutions: [
                            156543.03390625,
                            78271.516953125,
                            39135.7584765625,
                            19567.87923828125,
                            9783.939619140625,
                            4891.9698095703125,
                            2445.9849047851562,
                            1222.9924523925781,
                            611.4962261962891,
                            305.74811309814453,
                            152.87405654907226,
                            76.43702827453613,
                            38.218514137268066,
                            19.109257068634033,
                            9.554628534317017,
                            4.777314267158508,
                            2.388657133579254,
                            1.194328566789627,
                            0.5971642833948135
                        ],
                        zoom: 0
                    }
                }
            }
        };
        beforeEach(function() {
            div = TestUtil.setupTestDiv();
            map = BasiGX.util.ConfigParser.setupMap(appContext);
            layer = BasiGX.util.ConfigParser.createLayer({
                name: 'OSM WMS Farbig',
                type: 'TileWMS',
                treeColor: 'rgba(41, 213, 4, 0.26)',
                url: 'http://ows.terrestris.de/osm/service?',
                layers: 'OSM-WMS',
                legendUrl: 'http://ows.terrestris.de/osm/service?SERVICE=WMS&' +
                    'VERSION=1.3.0&REQUEST=GetMap&FORMAT=image%2Fpng&TRANSPAR' +
                    'ENT=true&LAYERS=OSM-WMS&TILED=true&WIDTH=256&HEIGHT=256&' +
                    'CRS=EPSG%3A3857&STYLES=&BBOX=978393.9620502554%2C7000408' +
                    '.798469583%2C983285.9318605067%2C7005300.768279834',
                topic: false, // TODO we should get rid of `topic`
                visibility: false,
                // this is our 'standard' for hover-enabled layers, both
                // `hoverable` and `hoverField` set
                hoverable: true,
                hoverField: 'HumptyDumpty'
            });
        });
        afterEach(function() {
            TestUtil.teardownTestDiv(div);
            map.setTarget(null);
            map = null;
            layer = null;
        });
        it('does not throw on setupMap method call', function() {
            var retVal = BasiGX.util.ConfigParser.setupMap();
            expect(retVal).to.be(null);
            var retVal2 = BasiGX.util.ConfigParser.setupMap(appContext);
            expect(retVal2).not.to.be(null);
        });
        it('returns an ol-map on setupMap method call', function() {
            expect(map).to.be.an(ol.Map);
        });
        it('added correct number of layers to map on ' +
           'setupMap method call', function() {
            expect(map.getLayers().getLength()).to.be(8);
        });
        it('assigned correct projection to map on ' +
           'setupMap method call', function() {
            expect(map.getView().getProjection().getCode()).
                to.be('EPSG:3857');
        });
        it('assigned correct zoom to map on setupMap method call', function() {
            expect(map.getView().getZoom()).to.be(13);
        });
        it('assigned correct center to map on ' +
           'setupMap method call', function() {
            expect(map.getView().getCenter()).
                to.eql([983487, 6998170]);
        });

        it('does not throw on createLayer method call', function() {
            expect(layer).not.to.be(null);
        });
        it('instanciates correct layertype on ' +
           'createLayer method call', function() {
            expect(layer).to.be.an(ol.layer.Tile);
        });
        it('instanciates correct sourcetype on ' +
           'createLayer method call', function() {
            expect(layer.getSource()).to.be.an(ol.source.Tile);
        });
        it('converts number string to array on ' +
           'convertStringToNumericArray method call', function() {
            var retVal = BasiGX.util.ConfigParser.
                convertStringToNumericArray('int', '3 , 2,1');
            expect(retVal).to.be.eql([3, 2, 1]);
        });
        it('converts float string to array on ' +
           'convertStringToNumericArray method call', function() {
            var retVal = BasiGX.util.ConfigParser.
                convertStringToNumericArray('float', '3.1415,2.00124,1.512172');
            expect(retVal).to.be.eql([3.1415, 2.00124, 1.512172]);
        });

        describe('hoverable and hoverField configuration', function() {
            it('reads out and respects hoverable and hoverField (enabled)',
                function() {
                    expect(layer.get('hoverable')).to.be(true);
                    expect(layer.get('hoverField')).to.be('HumptyDumpty');
                }
            );
            it('reads out and respects hoverable and hoverField (disabled)',
                function() {
                    var layer2 = BasiGX.util.ConfigParser.createLayer({
                        name: 'Only hoverField no hoverable',
                        type: 'TileWMS',
                        // this is our 'standard' for hover-disabled layers,
                        // both `hoverable` is false and `hoverField` set
                        hoverable: false,
                        hoverField: null
                    });
                    expect(layer2.get('hoverable')).to.be(false);
                    expect(layer2.get('hoverField')).to.be(null);
                }
            );
            it('reads out / respects hoverField (not configured)', function() {
                var layer3 = BasiGX.util.ConfigParser.createLayer({
                    name: 'Neither hoverField nor hoverable',
                    type: 'TileWMS'
                    // what happens if we do not have the props at all?
                });
                expect(layer3.get('hoverable')).to.be(false);
                expect(layer3.get('hoverField')).to.be(undefined);
            });
            it('reads out and respects hoverField (only hoverField)',
                function() {
                    var layer4 = BasiGX.util.ConfigParser.createLayer({
                        name: 'Only hoverField no hoverable',
                        type: 'TileWMS',
                        // what happens if only a `hoverField` is set
                        hoverField: 'HumptyDumpty'
                    });
                    expect(layer4.get('hoverable')).to.be(true);
                    expect(layer4.get('hoverField')).to.be('HumptyDumpty');
                }
            );
        });
    });

    describe('Layer and source types', function() {
        var parser;
        var map;
        var ajaxStub;
        var oldAppContext;
        var oldAutocreate;

        /**
         * Creates a minimal context with the given layers.
         *
         * @param {Array} mapLayers The layer configs.
         * @param {Object} merge Additional values of the context.
         * @return {Object} The context.
         */
        function context(mapLayers, merge) {
            return {data: {merge: Ext.apply({
                startCenter: '10,20',
                startZoom: 3,
                mapConfig: {
                    projection: 'EPSG:3857',
                    resolutions: '1000,500,250'
                },
                mapLayers: mapLayers
            }, merge)}};
        }

        beforeEach(function() {
            parser = BasiGX.util.ConfigParser;
            parser.layerArray = [];
            oldAppContext = parser.appContext;
            oldAutocreate = parser.autocreateLegends;
            ajaxStub = sinon.stub(Ext.Ajax, 'request');
            TestUtil.disableLogging();
            map = parser.setupMap(context([]));
        });

        afterEach(function() {
            ajaxStub.restore();
            TestUtil.enableLogging();
            parser.appContext = oldAppContext;
            parser.autocreateLegends = oldAutocreate;
            parser.layerArray = [];
            map.setTarget(null);
        });

        describe('#setupMap', function() {
            it('converts center and resolutions', function() {
                expect(map.getView().getCenter()).to.eql([10, 20]);
                expect(map.getView().getResolutions())
                    .to.eql([1000, 500, 250]);
            });
            // KNOWN BUG: the static layerArray is never reset, so every map
            // also gets the layers of all maps created before.
            it.skip('only adds the layers of the given context', function() {
                var layers = [{url: 'http://example.com/wms'}];
                parser.setupMap(context(layers));
                var second = parser.setupMap(context(layers));
                expect(second.getLayers().getLength()).to.be(1);
            });
            it('returns null for incomplete contexts', function() {
                expect(parser.setupMap({data: {merge: {}}})).to.be(null);
            });
        });

        describe('#createLayer', function() {
            it('creates tiled XYZ layers with tile grid', function() {
                var layer = parser.createLayer({
                    type: 'XYZ',
                    url: 'http://example.com/{z}/{x}/{y}.png',
                    tiled: true
                });
                expect(layer).to.be.an(ol.layer.Tile);
                expect(layer.getSource()).to.be.an(ol.source.XYZ);
                expect(layer.get('name')).to.be('No Name given');
            });
            it('creates tiled WMS layers', function() {
                var layer = parser.createLayer({
                    type: 'TileWMS',
                    url: 'http://example.com/wms',
                    layers: 'forest:trees',
                    tiled: true,
                    version: '1.3.0'
                });
                var source = layer.getSource();
                expect(source).to.be.an(ol.source.TileWMS);
                expect(source.getParams().TILED).to.be(true);
                expect(source.getParams().VERSION).to.be('1.3.0');
                expect(source.getTileGrid().getResolutions())
                    .to.eql([1000, 500, 250]);
            });
            it('creates image WMS layers by default', function() {
                var layer = parser.createLayer({
                    url: 'http://example.com/wms',
                    layers: 'forest:trees',
                    opacity: 0.5,
                    visibility: false
                });
                expect(layer).to.be.an(ol.layer.Image);
                expect(layer.getSource()).to.be.an(ol.source.ImageWMS);
                expect(layer.getSource().getParams().VERSION).to.be('1.1.1');
                expect(layer.getOpacity()).to.be(0.5);
                expect(layer.getVisible()).to.be(false);
            });
            // KNOWN BUG: the layer type is set to 'WMTS', but there is no
            // ol.layer.WMTS, so a TypeError is thrown for every WMTS layer.
            it.skip('creates WMTS layers', function() {
                var layer = parser.createLayer({
                    type: 'WMTS',
                    url: 'http://example.com/wmts',
                    layers: 'basemap',
                    tilematrixset: 'google3857',
                    format: 'image/png',
                    style: 'default'
                });
                var source = layer.getSource();
                expect(layer).to.be.an(ol.layer.Tile);
                expect(source).to.be.an(ol.source.WMTS);
                expect(source.getLayer()).to.be('basemap');
                expect(source.getMatrixSet()).to.be('google3857');
                expect(source.getTileGrid().getResolutions()).to.have.length(14);
            });
            it('creates WFS layers loading GeoJSON', function() {
                var layer = parser.createLayer({
                    type: 'WFS',
                    url: 'http://example.com/wfs',
                    layers: 'forest:trees'
                });
                var source = layer.getSource();
                expect(layer).to.be.an(ol.layer.Vector);
                source.loadFeatures([0, 0, 10, 10], 1, map.getView()
                    .getProjection());
                var opts = ajaxStub.firstCall.args[0];
                expect(opts.url).to.be('http://example.com/wfs');
                expect(opts.params.typeName).to.be('forest:trees');
                expect(opts.params.bbox).to.contain('EPSG:3857');
                opts.success({responseText: JSON.stringify({
                    type: 'FeatureCollection',
                    features: [{
                        type: 'Feature',
                        geometry: {type: 'Point', coordinates: [1, 1]},
                        properties: {name: 'Oak'}
                    }]
                })});
                expect(source.getFeatures()).to.have.length(1);
                // failures are only logged
                expect(function() {
                    opts.failure({status: 500});
                }).to.not.throwException();
            });
            it('creates WFS cluster layers with color', function() {
                var random = parser.createLayer({
                    type: 'WFSCluster',
                    url: 'http://example.com/wfs',
                    icon: 'tree.png'
                });
                expect(random).to.be.an(ol.layer.Vector);
                expect(random.get('clusterColorString'))
                    .to.match(/^rgba\(\d+,\d+,\d+,0\.5\)$/);
                expect(random.get('icon')).to.be('tree.png');
                var fixed = parser.createLayer({
                    type: 'WFSCluster',
                    clusterColorString: 'rgba(1,2,3,0.5)'
                });
                expect(fixed.get('clusterColorString'))
                    .to.be('rgba(1,2,3,0.5)');
            });
            it('applies custom params without overwriting', function() {
                var layer = parser.createLayer({
                    name: 'trees',
                    url: 'http://example.com/wms',
                    customParams: {name: 'other', foo: 'bar'}
                });
                expect(layer.get('name')).to.be('trees');
                expect(layer.get('foo')).to.be('bar');
            });
            it('generates legend urls if configured', function() {
                parser.autocreateLegends = true;
                var layer = parser.createLayer({
                    url: 'http://example.com/wms',
                    layers: 'forest:trees'
                });
                var legendUrl = layer.get('legendUrl');
                expect(legendUrl.indexOf('http://example.com/wms?')).to.be(0);
                expect(legendUrl).to.contain('REQUEST=GetLegendGraphic');
                expect(legendUrl).to.contain('LAYER=forest:trees');
            });
        });

        describe('#getLayersArray', function() {
            it('warns about invalid contexts', function() {
                parser.getLayersArray({data: {}});
                expect(parser.layerArray).to.eql([]);
            });
            it('creates nested folders', function() {
                parser.getLayersArray(context([{
                    type: 'Folder',
                    name: 'outer',
                    checked: true,
                    layers: [{
                        type: 'Folder',
                        name: 'inner',
                        layers: [{url: 'http://example.com/wms'}]
                    }]
                }]));
                var outer = parser.layerArray[0];
                expect(outer).to.be.an(ol.layer.Group);
                expect(outer.getVisible()).to.be(true);
                var inner = outer.getLayers().item(0);
                expect(inner.get('name')).to.be('inner');
                expect(inner.getVisible()).to.be(false);
                expect(inner.getLayers().getLength()).to.be(1);
            });
            it('uses the SHOGun layer tree', function() {
                var mapLayers = [
                    {id: 1, name: 'one', url: 'http://example.com/wms'},
                    {id: 2, name: 'two', url: 'http://example.com/wms'},
                    {id: 3, name: 'three', url: 'http://example.com/wms'}
                ];
                var tree = [{
                    parentId: null,
                    children: [{
                        leaf: false,
                        name: 'folder',
                        expanded: true,
                        children: [{
                            leaf: false,
                            name: 'subfolder',
                            children: [
                                {leaf: true, mapLayerId: 2, checked: true}
                            ]
                        }, {
                            leaf: true, mapLayerId: 1, checked: false
                        }]
                    }, {
                        leaf: true, mapLayerId: 3, checked: true
                    }]
                }];
                parser.getLayersArray(context(mapLayers, {
                    layerTreeConfig: Ext.encode(tree)
                }));
                expect(parser.layerArray).to.have.length(2);
                var folder = parser.layerArray[0];
                expect(folder.get('name')).to.be('folder');
                expect(folder.get('expanded')).to.be(true);
                // a checked layer makes all parent folders visible
                expect(folder.getVisible()).to.be(true);
                var children = {};
                folder.getLayers().forEach(function(child) {
                    children[child.get('name')] = child;
                });
                expect(children.one.getVisible()).to.be(false);
                expect(children.subfolder.getVisible()).to.be(true);
                expect(children.subfolder.getLayers().item(0).get('name'))
                    .to.be('two');
                expect(parser.layerArray[1].get('name')).to.be('three');
            });
        });

        describe('#getNodeFromConfigById', function() {
            it('finds layers by id', function() {
                var cfg = [{id: 1}, {id: 2, name: 'two'}];
                expect(parser.getNodeFromConfigById(2, cfg).name)
                    .to.be('two');
                expect(parser.getNodeFromConfigById(3, cfg))
                    .to.be(undefined);
            });
        });

        describe('#convertStringToNumericArray', function() {
            it('converts arrays', function() {
                expect(parser.convertStringToNumericArray('int', ['1', '2.7']))
                    .to.eql([1, 2]);
                expect(parser.convertStringToNumericArray('float', ['2.5']))
                    .to.eql([2.5]);
            });
            it('returns the input for empty values', function() {
                expect(parser.convertStringToNumericArray('int', ''))
                    .to.be('');
                expect(parser.convertStringToNumericArray(null, '1,2'))
                    .to.be('1,2');
            });
        });
    });
});
