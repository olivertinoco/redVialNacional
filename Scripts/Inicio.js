var mapa;
var grupos = {};
var idsGrupos = [];
var desGrupos = [];
var urlServicios = [
    "https://sig.pvn.gob.pe/arcgis_server/rest/services/OPP/PROVIAS_NACIONAL_v10/MapServer/",
    "https://geosnirh.ana.gob.pe/server/rest/services/Mapa_Caso1_MIL1/MapServer/",
    "https://sigda.cultura.gob.pe/sigda/rest/services/v_3/base/MapServer/0",
    "https://sigda.cultura.gob.pe/sigda/rest/services/v_3/base/MapServer/1",
    "http://giserver.proviasnac.gob.pe/arcgis/rest/services/GEOVIAL/SERV_PVN_LIMITES_POLITICOS/FeatureServer/"
];
var menuServicios = ["69", "70", "71"];
var interfServ = ["75", "76", "77", "78", "79", "80", "81", "11003"];
var ctlBonto = [];
var ctlBotonInicial = [];
var ctlLayerTree;
var ctlSearchCoord;
var ctlCadToGis;
var ctlStreamVideo;
var ctlGestorLayers;
var ctlExtraerData;
var ctlButtonSearch;
var ctlButtonDownloadMan;
var ctlTextbox;
var ctlTextboxPACRI;
var mapaDefault;
var googleStreets;
var googleHybrid;
var googleSat;
var googleTerrain;
var osm_wms;
var memomaps;
var topmapa;
var toner;
var listaCodFotosPteBas = [];
var contCodFotosPteBas = 0;
var listaFotosPteBas = [];
var viajesContador = 0;
var viajesTotal = 0;
var viajesPaquete = 1024 * 100; // 100kB
var viajesArchivo = "";
var filesContador = 0;
var filesTotal = 0;
var fileSize = 0;
var files = [];
var geoPro;
var treeCapas;
var listaChecks = {};
var coloresGrupo = {};
var ordenGrupo = [];
var capaShortCut = {};
var filtroBusqueda = {};
var controlesBusqueda = {};
var valorBusqueda = {};
var comboBusqueda = {};
var grupoMarkers = [];
var listaGrupos = [];
var tipoDibujo = "";
var poligono = null;
var poligonoLibre = null;
var objGeom = null;
var mdCirculo = "";
var mdRadio = 1000;
var cPoligono = 0;
var cMouseDown = 0;
var opcionMenu = "";
var puntoInicio = null;
var tipoDibujoPer = "";
var tipoGeometria = "";
var layerGrupoBusqueda = null;
var controlLeyendas = null;
var controlEstadistica = null;
var idCheckSel = "";
var chkSel = false;
var existeAyudas = true;
var chkLeyendas = [];
var dataPopup = [];
var cargaStatLong = 0;
var hayViaje = {};
var capitalDepart = "";
var capaDepartamento = null;
var lsDatosGrillaPopup = {};
var markers = {};
var clusterMarkers = [];
var indiceClusterMarkers = 0;
var esGrupo = false;
var ordenCampos = {};
var listaDpto = [];
var listaProv = [];
var listaDist = [];
var gruposPtos = {};
var gruposPoly = {};

window.onload = function () {
    cargarMapa();
    Http.get("Mapa/listarCoordenadasGrupoMenu?idGrupo=0", mostrarRptaInicio);
    
    configurarMenuPrincipal();    

    require(["esri/rest/geoprocessor"], function (Geoprocessor) {
        geoPro = Geoprocessor;
    });

    Validacion.ValidarNumerosEnLinea("N");
    Validacion.ValidarNumerosNegativoEnLinea("NN");
}

function encodeBase64(text) {
    return btoa(unescape(encodeURIComponent(text)));
}

function decodeBase64(base64) {
    return decodeURIComponent(escape(atob(base64)));
}

function contarGeometrias() {
    try {
        var bounds = mapa.getBounds();
        var lstChecks = treeCapas.ObtenerListaChecks();
        var nCapaGrupo = ordenGrupo.length;
        var clave = "";
        var gruposVisible = {};

        for (var i = 0; i < nCapaGrupo; i++) {
            clave = ordenGrupo[i];
            if (clave in lstChecks) {
                var layerGrupo = grupos[clave];
                var tipo = lstChecks[clave].tipo;
                if (tipo != "" && layerGrupo != undefined) {
                    if (tipo != "1") {
                        layerGrupo.getLayers().forEach(function (layer) {
                            if ("toGeoJSON" in layer) {
                                var featureCapa = layer.toGeoJSON().features[0];
                                var coordenadas = featureCapa.geometry.coordinates;
                                var coorden = [];
                                coordenadas.forEach(function (c) {
                                    var nLineas = c.length;
                                    if (nLineas == 2) {
                                        if (!Array.isArray(c[1]) && !Array.isArray(c[0])) coorden.push([c[1], c[0]]);
                                    } else if (nLineas > 2) {
                                        for (var j = 0; j < nLineas; j++) {
                                            var nCampos = c[j].length;
                                            if (nCampos == 2 && !Array.isArray(c[j][1]) && !Array.isArray(c[j][0])) {
                                                coorden.push([c[j][1], c[j][0]]);
                                            }
                                        }
                                    }
                                });
                                var exito = false;
                                for (var j = 0; j < coorden.length; j++) {
                                    if (bounds.contains(coorden[j])) {
                                        exito = true;
                                        break;
                                    }
                                }
                                if (exito) {
                                    if (!(clave in gruposVisible)) {
                                        gruposVisible[clave] = 1;
                                    } else {
                                        var n = gruposVisible[clave];
                                        gruposVisible[clave] = n + 1;
                                    }
                                }
                            }
                        });
                    } else {
                        gruposVisible[clave] = gruposPtos[clave];
                    }
                }
            }
        }
        dvDatoLegend.innerHTML = "";
        var claves = Object.keys(gruposVisible);
        var nClaves = claves.length;
        var total = 0;
        for (var i = 0; i < nClaves; i++) {
            clave = claves[i];
            total = gruposVisible[clave];
            mostrarEstadisticas(clave, total);
        }
    } catch (err) {}
}

function mostrarEstadisticas(idGrupo, total) {
    var content = "";
    var elemento = document.getElementById(idGrupo);
    var color = coloresGrupo[idGrupo];
    var tipoGeom = +elemento.getAttribute("data-tipo");
    var nombreMenus = elemento.nextSibling.innerText;
    var linea = `
        <svg id="svgLeg${idGrupo}" style="fill:${color}" xmlns="http://www.w3.org/2000/svg"
	    width="16px" height="16px" viewBox="0 0 290.658 290.658" xml:space="preserve">
        <g><g><rect y="139.474" width="290.658" height="11.711"/></g></g>
        </svg>
    `;
    var poligon = `
        <svg id="svgLeg${idGrupo}" width="16px" height="16px" style="fill:${color}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" enable-background="new 0 0 24 24">
        <path d="M21.9,11.5l-4.5-7.8c-0.2-0.3-0.5-0.5-0.9-0.5h-9c-0.4,0-0.7,0.2-0.9,0.5l-4.5,7.8c-0.2,0.3-0.2,0.7,0,1l4.5,7.8c0.2,0.3,0.5,0.5,0.9,0.5h9c0.4,0,0.7-0.2,0.9-0.5l4.5-7.8C22,12.2,22,11.8,21.9,11.5z"/>
        </svg>
    `;
    var point = `
        <svg id="svgLeg${idGrupo}" width="32px" height="32px" style="fill:${color}" viewBox="-10 0 30 30" xmlns="http://www.w3.org/2000/svg">
        <circle cx="5" cy="5" r="3" stroke="#ffffff" />
        </svg>
    `;
    content += "<div id='menuEst";
    content += idGrupo;
    content += "' style='display:flex;justify-content:start;height:1rem;font-size:0.8rem'>";
    content += (tipoGeom == 1 ? point : tipoGeom == 2 ? linea : poligon);
    content += "<label>&nbsp;&nbsp;";
    content += nombreMenus;
    content += "</label>&nbsp;&nbsp;&nbsp;";
    content += "<span style='font-weight:bold'>";
    content += total;
    content += "</span>";
    content += "</div>";
    dvDatoLegend.innerHTML += content;
}


function cargarMapa() {
    mapaDefault = new L.LayerGroup();
    mapaDefault = L.tileLayer('http://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}', {
        maxZoom: 18,
        minZoom: 3,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    //mapaDefault = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    //    'maxZoom': 25,
    //    'attribution': 'RVN'
    //});
    mapasBasesCapas();

    mapa = L.map("divMapa", {
        'center': [-11.4384551, -76.7642199],
        'zoom': 5.75,
        'minZoom': 3,
        'renderer': L.canvas(),
        'attributionControl': true,
        'zoomControl':true,
        'layers': [
            mapaDefault
        ]
    });

    var posicionMouse = true;
    var divLoginMapa = document.getElementById("divLoginMapa");

    btnLogin.onclick = function () {
        opcionMenu = "datos Login";
        var spnIconLogin = document.getElementById("spnIconLogin");
        var exito = spnIconLogin.classList.contains("icon-menu-login");
        if (exito) {
            var username = document.getElementById("username");
            var password = document.getElementById("password");
            var divError = document.getElementById("error-for-username");
            username.style.boxShadow = "0px 0px 5px 1.5px #000, 1px 1px 1px rgba(0,0,0,0.35)";
            password.style.boxShadow = "0px 0px 5px 1.5px #000, 1px 1px 1px rgba(0,0,0,0.35)";
            username.value = "";
            password.value = "";
            divError.style.display = "none";
            divLoginMapa.style.display = "inline-block";
        } else {
            Alerta.Mensaje(divAlerta, "Mensaje", "Realmente desea cerrar la sesion ...?", "CerrarLogin");
        }
    }

    join_now.onclick = function () {
        divLoginMapa.style.display = "none";
    }

    btnLoginMenu.onclick = function () {
        var username = document.getElementById("username");
        var password = document.getElementById("password").value;
        var divError = document.getElementById("error-for-username");
        var datoUser = username.value;
        var claveEncriptada = encodeBase64(password);

        if (Validacion.ValidarDatos("R", "N", spnValida)) {
            var frm = new FormData();
            frm.append("usuario", datoUser);
            frm.append("clave", claveEncriptada);
            divLoginMapa.style.display = "none";
            divContainerMensaje.style.display = "inline";
            Http.post("Mapa/ValidarLogin", mostrarRptaLogin, frm, "text");
        } else {
            divError.style.display = "inline";
        }
    }

    mapa.on('dragend', function (e) {
        setTimeout(function (e) {
            contarGeometrias();
        }, 1000);
    });

    mapa.on('zoom', function (e) {
        setTimeout(function (e) {
            contarGeometrias();
        }, 1000);
    });

    mapa.addEventListener('click', function (e) {
        posicionMouse = !posicionMouse;
        if (!posicionMouse) {
            txtLatGeom.value = spnCoordenadas.getAttribute("data-lat");
            txtLngGeom.value = spnCoordenadas.getAttribute("data-lng");
        } else {
            txtLatGeom.value = "";
            txtLngGeom.value = "";
        }
        var divPrueba = document.getElementById("divPrueba");
        var oculto = divPrueba.style.display;
        if (oculto == "inline") {
            divPrueba.style.display = "none";
            return;
        }
        if (opcionMenu == "") {
            var lstChecks = treeCapas.ObtenerListaChecks();
            var nCapaGrupo = ordenGrupo.length;
            var clave = "";
            var coordGrupo = {};
            var exito = false;

            for (var i = 0; i < nCapaGrupo; i++) {
                clave = ordenGrupo[i];
                if (clave in lstChecks) {
                    var layerGrupo = grupos[clave];
                    var coordCapas = [];
                    var coordLayer = {};
                    if (lstChecks[clave].tipo != "" && lstChecks[clave].tipo != "1" && layerGrupo != undefined) {
                        layerGrupo.getLayers().forEach(function (layer) {
                            if ("toGeoJSON" in layer) {
                                exito = true;
                                var featureCapa = layer.toGeoJSON().features[0];
                                if (featureCapa != null && featureCapa.p != null) {
                                    var idCapa = featureCapa.p.id;
                                    var coordenadas = featureCapa.geometry.coordinates;
                                    var coorden = [];
                                    coordenadas.forEach(function (c) {
                                        var nLineas = c.length;
                                        if (nLineas == 2) {
                                            if (!Array.isArray(c[1]) && !Array.isArray(c[0])) coorden.push([c[1], c[0]]);
                                        } else if (nLineas > 2) {
                                            for (var j = 0; j < nLineas; j++) {
                                                var nCampos = c[j].length;
                                                if (nCampos == 2 && !Array.isArray(c[j][1]) && !Array.isArray(c[j][0])) {
                                                    coorden.push([c[j][1], c[j][0]]);
                                                }
                                            }
                                        }
                                    });
                                    if (coorden.length > 0) {
                                        var latlng = L.GeometryUtil.closest(mapa, coorden, [e.latlng.lat, e.latlng.lng]);
                                        coordLayer = { "idCapa": idCapa, "coords": latlng };
                                        coordCapas.push(coordLayer);
                                    }
                                }
                            }
                        });
                        coordGrupo[clave] = coordCapas;
                    }
                }
            }

            var minIdGrupo = "";
            var minIdCapa = "";
            var minDistancia = 1000000;
            var minCoord = {};
            if (exito) {
                var claves = Object.keys(coordGrupo);
                var nClaves = claves.length;
                for (var i = 0; i < nClaves; i++) {
                    clave = claves[i];
                    var aCoordGrupo = coordGrupo[clave];
                    var nCapas = aCoordGrupo.length;
                    for (var j = 0; j < nCapas; j++) {
                        try {
                            var item = aCoordGrupo[j];
                            var coordenada = item.coords;
                            var distancia = coordenada.distance;
                            if (distancia < minDistancia) {
                                minIdGrupo = clave;
                                minIdCapa = item.idCapa;
                                minDistancia = distancia;
                                minCoord = coordenada;
                            }
                        } catch (error) {
                            console.log(error);
                        }
                    }
                }
            }

            if (layerGrupoBusqueda != null) {
                layerGrupoBusqueda.eachLayer(function (layer) {
                    var featureCapa = layer.toGeoJSON().features[0];
                    var idGrupo = featureCapa.p.g;
                    var idCapa = featureCapa.p.id;
                    var coordenadas = featureCapa.geometry.coordinates;
                    var coordenBusqueda = [];
                    coordenadas.forEach(function (c) {
                        var nLineas = c.length;
                        if (nLineas == 2) {
                            if (!Array.isArray(c[1]) && !Array.isArray(c[0])) {
                                coordenBusqueda = [c[1], c[0]];
                                var distancia = mapa.distance(coordenBusqueda, [e.latlng.lat, e.latlng.lng]);
                                if (distancia < minDistancia) {
                                    exito = true;
                                    minIdGrupo = idGrupo;
                                    minIdCapa = idCapa;
                                    minDistancia = distancia;
                                    minCoord = coordenBusqueda;
                                }
                            }
                        } else if (nLineas > 2) {
                            for (var j = 0; j < nLineas; j++) {
                                var nCampos = c[j].length;
                                if (nCampos == 2 && !Array.isArray(c[j][1]) && !Array.isArray(c[j][0])) {
                                    coordenBusqueda = [c[j][1], c[j][0]];
                                    var distancia = mapa.distance(coordenBusqueda, [e.latlng.lat, e.latlng.lng]);
                                    if (distancia < minDistancia) {
                                        exito = true;
                                        minIdGrupo = idGrupo;
                                        minIdCapa = idCapa;
                                        minDistancia = distancia;
                                        minCoord = coordenBusqueda;
                                    }
                                }
                            }
                        }
                    });

                });
            }
            if (exito) {
                traerDatosGeom(minIdGrupo, minIdCapa, minCoord);
            }
        }
    });

    mapa.addEventListener('mousemove', (e) => {
        cMouseDown++;
        var geolat = e.latlng.lat.toFixed(5);
        var geolng = e.latlng.lng.toFixed(5);
        var latlng = "lat: " + geolat + ", lng: " + geolng;
        if (posicionMouse) {
            spnCoordenadas.style.fontWeight = "normal";
            spnCoordenadas.innerHTML = latlng;
            spnCoordenadas.setAttribute("data-lat", geolat);
            spnCoordenadas.setAttribute("data-lng", geolng);
        }
        if (tipoDibujoPer != "") {
            var puntoFin = [e.latlng.lat, e.latlng.lng];
            var distancia = L.GeometryUtil.distance(mapa, puntoInicio, puntoFin);
            switch (tipoDibujoPer) {
                case "CI":
                    var radio = distancia * 5000;
                    objGeom.setRadius(radio);
                    break;
                case "TI":
                    if (objGeom != null) mapa.removeLayer(objGeom);
                    var c = distancia / 100;
                    var p1x = puntoInicio[0] - c;
                    var p1y = puntoInicio[1] - c;
                    var p2x = puntoInicio[0] + c;
                    var p2y = puntoInicio[1];
                    var p3x = puntoInicio[0] - c;
                    var p3y = puntoInicio[1] + c;
                    var p1 = new L.LatLng(p1x, p1y),
                        p2 = new L.LatLng(p2x, p2y),
                        p3 = new L.LatLng(p3x, p3y),
                        polygonPoints = [p1, p2, p3];

                    objGeom = new L.Polygon(polygonPoints);
                    mapa.addLayer(objGeom);
                    break;
                case "RI":
                    if (objGeom != null) mapa.removeLayer(objGeom);
                    var c = distancia / 100;
                    var bounds = [[puntoInicio[0] - c, puntoInicio[1] - 1.5 * c], [puntoInicio[0] + c, puntoInicio[1] + 1.5 * c]];
                    objGeom = L.rectangle(bounds, { color: "#ff0000", weight: 2 });
                    objGeom.addTo(mapa);
                    break;
                case "LI":
                    var punto = new L.LatLng(e.latlng.lat, e.latlng.lng);
                    poligonoLibre.addLatLng(punto);
                    break;
            }
        }
    });

    mapa.addEventListener('dblclick', (e) => {
        tipoDibujo = "";
        cPoligono = 0;
        marcarDepa();
    });

    mapa.addEventListener('mouseup', (e) => {
        crearDibujo(e.latlng.lat, e.latlng.lng);
    });

    mapa.addEventListener('mousedown', (e) => {
        cMouseDown = 0;
        if (tipoDibujo != "") e.target.dragging.disable();
        else e.target.dragging.enable();
        puntoInicio = [e.latlng.lat, e.latlng.lng];
        switch (tipoDibujo) {
            case "C":
                tipoDibujoPer = "CI";
                objGeom = L.circle(puntoInicio, {
                    color: '#ff0000',
                    fillColor: '#f03',
                    fillOpacity: 0.5,
                    radius: 10000
                });
                objGeom.addTo(mapa);
                break;
            case "T":
                tipoDibujoPer = "TI";
                var c = 0.1;
                var p1x = e.latlng.lat - c;
                var p1y = e.latlng.lng - c;
                var p2x = e.latlng.lat + c;
                var p2y = e.latlng.lng;
                var p3x = e.latlng.lat - c;
                var p3y = e.latlng.lng + c;
                var p1 = new L.LatLng(p1x, p1y),
                    p2 = new L.LatLng(p2x, p2y),
                    p3 = new L.LatLng(p3x, p3y),
                    polygonPoints = [p1, p2, p3];

                objGeom = new L.Polygon(polygonPoints);
                mapa.addLayer(objGeom);
                break;
            case "R":
                tipoDibujoPer = "RI";
                var c = 0.1;
                var bounds = [[e.latlng.lat - c, e.latlng.lng - 1.5 * c], [e.latlng.lat + c, e.latlng.lng + 1.5 * c]];
                objGeom = L.rectangle(bounds, { color: "#ff0000", weight: 2 });
                objGeom.addTo(mapa);
                break;
            case "L":
                tipoDibujoPer = "LI";
                var punto = new L.LatLng(e.latlng.lat, e.latlng.lng);
                poligonoLibre = new L.Polygon(punto);
                mapa.addLayer(poligonoLibre);
                poligonoLibre.addLatLng(punto);
                break;
        }
    });
}

function mostrarRptaLogin(rpta) {
    divContainerMensaje.style.display = "none";
    if (rpta) {
        if (!rpta.startsWith("Error")) {
            var lista = rpta.split("~");
            var cadena = "", menuInicial = [], menus = [];
            var iconLogin = document.getElementById("spnIconLogin");
            var textLogin = document.getElementById("spnTextLogin");
            var spnTextLoginDatos = document.getElementById("spnTextLoginDatos");
            textLogin.innerText = "Log out";
            iconLogin.classList.remove("icon-menu-login");
            iconLogin.classList.add("icon-menu-login-in");
            menuInicial = ctlBonto.split("~");
            spnTextLoginDatos.innerText = lista[0];
            menus = lista[1].split("|");
            var nReg = menus.length;
            for (var i = 0; i < nReg; i++) {
                if (menuInicial[i].split("|")[1] == "0") {
                    cadena = menus[i] + "|0";
                    menuInicial[i] = cadena;
                }
            }
            ctlBonto = menuInicial.join("~");
            controlBotonesMenu();
            Alerta.Mensaje(divAlerta, "Mensaje", "Se Acredito en el Sistema de forma Correcta !!...", "ErrorLogin1", false);
        } else {
            Alerta.Mensaje(divAlerta, "Mensaje", rpta, "ErrorLogin2", false);
        }
    } else {
        Alerta.Mensaje(divAlerta, "Mensaje", "El usuario NO esta Registrado en el Sistema", "ErrorLogin3", false);
    }
}

function mostrarRptaInicio(rpta) {
    if (rpta) {
        var lista = rpta.split("^");
        var listaMenu = lista[1].split("~");
        treeCapas = new GUI.TreeViewCheck(listaMenu, divMenu);
        if (lista[0] != "") {
            var chk = document.getElementById(lista[0]);
            chk.checked = true;
            marcarCheck(true, chk);
        }
        ctlBonto = lista[2];
        ctlBotonInicial = lista[2];
        controlBotonesMenu();
        configurarBotonesMenu();
    }
}

function mostrarRptaGrupo(rpta) {
    if (rpta) {
        var lista = rpta.split("~");
        var nroReg1 = lista.length;
        if (nroReg1 == 1) {
            if (viajesTotal == 1) {
                obtenerCapaAyudas();
                divContainerMensaje.style.display = "none";
                Alerta.Mensaje(divAlerta, "Mensaje", "No se ha encontrado Información que mostrar...", "Error01", false);
            }
        }
        
        var layerGrupo = new L.LayerGroup();
        var campos = lista[0].split("|");
        var idGrupo = campos[0];
        markers[idGrupo] = new L.markerClusterGroup({
            zoomToBoundsOnClick: false
        });
        var eServicio = campos[1];
        var color = campos[2];
        var grosor = campos[3];
        var styleLayout = campos[4];
        var pathService = campos[5];
        var iconBase64 = campos[6];
        var grosorPunto = (campos[7] == undefined ? "200" : campos[7]);
        var iconoBlinkYellow = new L.icon({
            iconUrl: hdfRaiz.value + "Icons/Ripple_yellow.svg",
            iconSize: [48, 48]
        });
        var lstChecks = treeCapas.ObtenerListaChecks();
        var esPunto;
        var hasGeometry = true;
        var nroCoincide = 0;
        hayViaje[idGrupo] = [];
        hayViaje[idGrupo].push(true);

        crearBotonesCapas(lstChecks);
        coloresGrupo[idGrupo] = color;

        if (eServicio == "0") {
            for (var i = 1; i < nroReg1; i++) {
                var capa = lista[i];
                var subCampos = capa.split("|");
                try {
                    esPunto = false;
                    var geometria = L.geoJSON(JSON.parse(subCampos[0]), {
                        style: function (feature) {
                            switch (grosor) {
                                case '0.75':
                                    return {
                                        color: color,
                                        weight: 0.75,
                                        dashArray: styleLayout
                                    };
                                    break;
                                case '10':
                                    return {
                                        color: color,
                                        weight: 3,
                                        dashArray: styleLayout
                                    };
                                    break;
                            }
                        },
                        onEachFeature: function (feature, layer) {
                            var props = layer.feature.p;
                            var geometryType = feature.geometry.type;
                            var coord = feature.geometry.coordinates;
                            props.id = subCampos[1];
                            props.g = idGrupo;
                            props.tipo = lstChecks[idGrupo].tipo;
                            props.prog = (subCampos[3] == undefined ? "" : subCampos[3]);
                            props.nomb = (subCampos[4] == undefined ? "" : subCampos[4]);
                            props.idColor = (subCampos[5] == undefined ? "" : subCampos[5]);
                            nroCoincide++;

                            //if (hasGeometry) {
                            //    hasGeometry = false;
                            //    llenarcanvaLegend(geometryType, color, idGrupo);
                            //}
                            if (idGrupo == "11002") {
                                var colorPoly = fillPolygon(props.idColor);
                                layer.setStyle({
                                    fillColor: colorPoly,
                                    fillOpacity: 0.7,
                                    weight: 2
                                });
                            }
                            if (props.prog != "" && idGrupo != "11002") {
                                var tooltipContent = `
                                    <div>${props.prog}</div>
                                    <div>${props.nomb}</div>
                                `;
                                layer.bindTooltip(tooltipContent, {
                                    permanent: true,
                                    closeButton: false,
                                    offset: L.point(0, -10),
                                    direction: "left",
                                    className: "countryLabel"
                                });
                                layer.openTooltip();
                            }
                            if (interfServ.indexOf(idGrupo) > -1) {
                                var latlng, pos;
                                var coordenadas = coord;
                                var latitud, longitud;
                                try {
                                    pos = Math.floor(coordenadas.length / 2);
                                    latlng = coordenadas[pos];
                                    if (latlng.length == 2) {
                                        latitud = latlng[1];
                                        longitud = latlng[0];
                                    } else {
                                        pos = Math.floor(latlng.length / 2);
                                        var item = latlng[pos];
                                        if (item.length == 2) {
                                            latitud = item[1];
                                            longitud = item[0];
                                        } else {
                                            pos = Math.floor(item.length / 2);
                                            var item = item[pos];
                                            if (item.length == 2) {
                                                latitud = item[1];
                                                longitud = item[0];
                                            } else {
                                                pos = Math.floor(item.length / 2);
                                                var item = item[pos];
                                                if (item.length == 2) {
                                                    latitud = item[1];
                                                    longitud = item[0];
                                                }
                                            }
                                        }
                                    }
                                    mapa.setView([latitud, longitud], 20);
                                } catch (error) { }
                            }
                        },
                        pointToLayer: function (feature, latlng) {
                            var circulo;
                            esPunto = true;
                            if (subCampos[2] == "3") {
                                circulo = L.marker(latlng, {
                                    icon: iconoBlinkYellow
                                });
                            } else {
                                circulo = L.circle(latlng, (idGrupo == "11003" ? 5 : 100), {
                                    color: color,
                                    opacity: 0.75,
                                    weight: 1.5,
                                    fillColor: color,
                                    fillOpacity: 0.25,
                                    bubblingMouseEvents: false
                                });
                            }
                            markers[idGrupo].addLayer(circulo);
                            return circulo.on({
                                click: function (e) {
                                    esGrupo = false;
                                    popupCirculo(e, feature);
                                }
                            });
                        }
                    });
                    
                    if (esPunto) {
                        markers[idGrupo].addTo(layerGrupo);
                        if (!(idGrupo in gruposPtos)) {
                            gruposPtos[idGrupo] = 1;
                        } else {
                            gruposPtos[idGrupo]++;
                        }
                    }else {
                        geometria.addTo(layerGrupo);
                        if (!(idGrupo in gruposPoly)) {
                            gruposPoly[idGrupo] = 1;
                        } else {
                            gruposPoly[idGrupo]++;
                        }
                    }

                } catch (error) {
                    /*console.log(error);*/
                }
            }

            //var spnMenuLeg = document.getElementById("spnMenuLeg" + idGrupo);
            //if (nroCoincide != 0) spnMenuLeg.innerText = "(" + nroCoincide + ")";

        } else if (eServicio == "1") {
            var etiqueta = "NM_DEPA";
            var etiqueta02 = "";
            etiqueta02 += "<p>nombre: <strong>{";
            etiqueta02 += etiqueta;
            etiqueta02 += "}</strong></p>";

            var iconDepart = new L.icon({
                iconUrl: "data:image/svg+xml;base64," + iconBase64,
                iconSize: [16, 16],
                shadowSize: [10, 10]
            });

            try {
                capaDepartamento = L.esri.featureLayer({
                    url: urlServicios[(menuServicios.indexOf(idGrupo) > -1 ? 4 : 0)] + pathService,
                    //filter: function (feature, layer) {
                    //    if (feature.properties.NM_DEPA == 'SAN MARTIN') {
                    //        return true;
                    //    } else {
                    //        return false;
                    //    }
                    //},
                    onEachFeature: function (feature, layer) {
                        var props = layer.feature.properties;
                        props.nombre = props.NM_DEPA;
                    },
                    style: function (feature) {
                        return {
                            fillColor: color,
                            color: color,
                            weight: 2,
                            opacity: 1,
                            fillOpacity: 0.2,
                            dashArray: styleLayout
                        }
                    },
                    pointToLayer: function (feature, latlng) {
                        return L.marker(latlng, {
                            icon: iconDepart
                        });
                    }
                }).bindPopup(function (layer) {
                    capitalDepart = layer.feature.properties.NM_DEPA;
                    //return L.Util.template(
                    //    etiqueta02,
                    //    layer.feature.properties
                    //);
                });
                capaDepartamento.addTo(layerGrupo);

            } catch (error) {}
        };

        if (Object.keys(layerGrupo._layers).length > 0) {
            layerGrupo.addTo(mapa);
            grupos[idGrupo] = layerGrupo;
        }
        
    } else {
        if (viajesTotal == 1) {
            divContainerMensaje.style.display = "none";
            Alerta.Mensaje(divAlerta, "Mensaje", "No se ha encontrado Información que mostrar...", "Error01", false);
        }
    }

    viajesContador++;

    if (viajesContador < viajesTotal) {
        obtenerCapa();
    } else {
        divContainerMensaje.style.display = "none";
        obtenerCapaAyudas();
        configurarClusters();
        var lstChecks = treeCapas.ObtenerListaChecks();
        crearBotonesCapas(lstChecks);
        contarGeometrias();
    }
}

function llenarcanvaLegend(geometry, color, idGrupo) {
    var content = "";
    var tipoGeom = (geometry.indexOf("Point") > -1 ? 1 : geometry.indexOf("Line") > -1 ? 2 : geometry.indexOf("Polygon") > -1 ? 3 : 4);
    var nombreMenus = document.getElementById(idGrupo).nextSibling.innerText;
    var linea = `
        <svg id="svgLeg${idGrupo}" style="fill:${color}" xmlns="http://www.w3.org/2000/svg"
	    width="16px" height="16px" viewBox="0 0 290.658 290.658" xml:space="preserve">
        <g><g><rect y="139.474" width="290.658" height="11.711"/></g></g>
        </svg>
    `;
    var poligon = `
        <svg id="svgLeg${idGrupo}" width="16px" height="16px" style="fill:${color}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" enable-background="new 0 0 24 24">
        <path d="M21.9,11.5l-4.5-7.8c-0.2-0.3-0.5-0.5-0.9-0.5h-9c-0.4,0-0.7,0.2-0.9,0.5l-4.5,7.8c-0.2,0.3-0.2,0.7,0,1l4.5,7.8c0.2,0.3,0.5,0.5,0.9,0.5h9c0.4,0,0.7-0.2,0.9-0.5l4.5-7.8C22,12.2,22,11.8,21.9,11.5z"/>
        </svg>
    `;
    var point = `
        <svg id="svgLeg${idGrupo}" width="32px" height="32px" style="fill:${color}" viewBox="-10 0 30 30" xmlns="http://www.w3.org/2000/svg">
        <circle cx="5" cy="5" r="3" stroke="#ffffff" />
        </svg>
    `;
    content += "<div id='menuLeg";
    content += idGrupo;
    content += "' style='display:flex;justify-content:start;height:1rem;font-size:0.8rem'>";
    content += (tipoGeom == 1 ? point : tipoGeom == 2 ? linea : poligon);
    content += "<label>&nbsp;&nbsp;";
    content += nombreMenus;
    content += "</label>&nbsp;&nbsp;&nbsp;";
    content += "<span style='font-weight:bold' id='spnMenuLeg";
    content += idGrupo;
    content += "'></span>";
    content += "</div>";
    var dvDatoLegend = document.getElementById("dvDatoLegend");
    dvDatoLegend.innerHTML += content;
}

function configurarClusters() {
    var claves = Object.keys(markers);
    var nClaves = claves.length;
    for (var i = 0; i < nClaves; i++) {
        clave = claves[i];
        markers[clave].on('clusterclick', function (e) {
            esGrupo = true;
            indiceClusterMarkers = 0;
            clusterMarkers = e.layer.getAllChildMarkers();
            var nRegClus = clusterMarkers.length;
            var datos = "";
            if (nRegClus > 0) {
                for (var i = 0; i < nRegClus; i++) {
                    datos += clusterMarkers[i].feature.p.g;
                    datos += "|";
                    datos += clusterMarkers[i].feature.p.id;
                    if (i < nRegClus - 1) datos += "~";
                }
                console.log(datos);
            }



            popupCirculo(clusterMarkers[indiceClusterMarkers], null);
        });
    }
}

function marcarDepa() {
    try {
        capaDepartamento.query().where(`NM_DEPA = '${capitalDepart}'`).run(function (error, featureCollection) {
            if (featureCollection && featureCollection.features) {
                //console.log("Extracted feature collection:", featureCollection);

                L.geoJSON(featureCollection, {
                    style: function (feature) {
                        return {
                            fillColor: '#FF5733',
                            color: '#000000',
                            weight: 3,
                            opacity: 1,
                            fillOpacity: 0.7
                        };
                    }
                }).addTo(mapa);


                featureCollection.features.forEach(function (feature) {
                    //console.log("Feature properties:", feature.properties);
                });
            } else {
                console.log("Es invalida la featureCollection");
            }
        });
    } catch (error) {}
}

function fillPolygon(id) {
    var color;
    switch (id) {
        case "1":
            color = "#bb8fce";
            break;
        case "2":
            color = "#f5b7b1";
            break;
        case "3":
            color = "#aed6f1";
            break;
        case "4":
            color = "#a9dfbf";
            break;
        case "5":
            color = "#fcf3cf";
            break;
        case "6":
            color = "#fcf3cf";
            break;
        case "7":
            color = "#dc7633";
            break;
        case "8":
            color = "#f5cba7";
            break;
        case "9":
            color = "#f9e79f";
            break;
        case "10":
            color = "#fcf3cf";
            break;
        case "11":
            color = "#f6ddcc";
            break;
        case "12":
            color = "#fbeee6";
            break;
        case "13":
            color = "#fef5e7";
            break;
        case "14":
            color = "#eafaf1";
            break;
        case "15":
            color = "#2874a6";
            break;
        case "16":
            color = "#73c6b6";
            break;
        case "17":
            color = "#a3e4d7";
            break;
        case "18":
            color = "#dc7633";
            break;
        case "19":
            color = "#ba4a00";
            break;
        case "20":
            color = "#edbb99";
            break;
        case "21":
            color = "#d4e6f1";
            break;
        case "22":
            color = "#abebc6";
            break;
        case "23":
            color = "#d98880";
            break;
        case "24":
            color = "#ba4a00";
            break;
        case "25":
            color = "#7d3c98";
            break;
        case "26":
            color = "#5dade2";
            break;
        case "27":
            color = "#16a085";
            break;
        case "28":
            color = "#f1c40f";
            break;
        case "29":
            color = "#a04000";
            break;
        case "30":
            color = "#c39bd3";
            break;
    }
    return color;
}

function popupCirculo(e, feature = null) {
    var layer;
    var id, grupo;
    
    var latlng = e.latlng;
    if (e.target != undefined) layer = e.target;
    else layer = e;
    if (esGrupo) {
        latlng = e._latlng;
    }

    if (layer.feature != undefined) {
        id = layer.feature.p.id;
        grupo = layer.feature.p.g;
    } else {
        id = feature.p.id;
        grupo = feature.p.g;
    }
    var puente = 0;
    var titulo = "";
    var puenteMalo = "";
    switch (grupo) {
        case "72":
            puente = -2;
            titulo = "DATOS DE PUENTE BASICOS";
            puenteMalo = "3";
            break;
        case "73":
            puente = -3;
            titulo = "DATOS DE PUENTE EN ESTUDIOS";
            puenteMalo = "4";
            break;
        case "74":
            puente = -4;
            titulo = "DATOS DE PUENTE EN OBRAS";
            puenteMalo = "4";
            break;
        case "11003":
            puente = 11003;
            titulo = "DATOS PROGRESIVAS";
            puenteMalo = "4";
            break;
        default:
            puente = grupo;
    }
    Http.get("Mapa/listarDatosPuenteBasico?idPuente=" + puente + "|" + id, function (rpta) {
        if (rpta) {
            var content = "";
            var data = rpta.split("~");
            if (data[1] == undefined) {
                var campos = data[0].split("|");

                content = "<div style='text-align: center;'>"
                if (esGrupo) {
                    content += "<div><span>";
                    content += indiceClusterMarkers + 1;
                    content += " / ";
                    content += clusterMarkers.length;
                    content += "</span></div>";
                }
                content += "<p style='text-align:center;font-weight:bold'>"
                content += titulo;
                content += "</p>";
                content += "<table class='fijarTabla'>";
                if (grupo == "72") {
                    content += "<tr>";
                    content += "<td colspan='2' style='text-align: center;'>";
                    content += "<image id='imgBridge' src='data:image/jpg;base64,";
                    content += campos[11];
                    content += "' style='object-fit:contain;width:150px;height:150px;'></image>";
                    content += "</td>";
                    content += "</tr>";
                }
                content += "<tr>";
                content += "<td><span style='font-weight:bold'>";
                content += "Nom:";
                content += "</span></td>";
                content += "<td class='text-left-popup'>";
                content += campos[0];
                content += "</td>";
                content += "</tr>";
                content += "<tr>";
                content += "<td><span style='font-weight:bold'>";
                content += "Tipo:";
                content += "</span></td>";
                content += "<td class='text-left-popup'>";
                content += campos[1];
                content += "</td>";
                content += "</tr>";
                content += "<tr>";
                content += "<td><span style='font-weight:bold'>";
                content += "Desc:";
                content += "</span></td>";
                content += "<td class='text-left-popup'>";
                content += campos[2];
                content += "</td>";
                content += "</tr>";
                content += "<tr>";
                content += "<td><span style='font-weight:bold'>";
                content += "Long:";
                content += "</span></td>";
                content += "<td class='text-left-popup'>";
                content += campos[3];
                content += "</td>";
                content += "</tr>";
                content += "<tr>";
                content += "<td><span style='font-weight:bold'>";
                content += "Cond:";
                content += "</span></td>";
                content += "<td class='text-left-popup'";
                content += (campos[4] == puenteMalo) ? "style='color:red'" : "";
                content += ">";
                content += campos[5];
                content += "</td>";
                content += "</tr>";

                if (grupo != "72") {
                    content += "<tr>";
                    content += "<td><span style='font-weight:bold'>";
                    content += "Ruta:";
                    content += "</span></td>";
                    content += "<td class='text-left-popup'>";
                    content += campos[6];
                    content += "</td>";
                    content += "</tr>";
                    content += "<tr>";
                    content += "<td><span style='font-weight:bold'>";
                    content += "Ubica:";
                    content += "</span></td>";
                    content += "<td style='max-width:100px;word-wrap:break-word'>";
                    content += campos[7];
                    content += "</td>";
                    content += "</tr>";
                    content += "<tr>";
                    content += "<td><span style='font-weight:bold'>";
                    content += "PFIS:";
                    content += "</span></td>";
                    content += "<td class='text-left-popup'>";
                    content += campos[8];
                    content += "</td>";
                    content += "</tr>";
                    content += "<tr>";
                    content += "<td><span style='font-weight:bold'>";
                    content += "Progresiva:";
                    content += "</span></td>";
                    content += "<td class='text-left-popup'>";
                    content += campos[9];
                    content += "</td>";
                    content += "</tr>";
                    content += "<tr>";
                    content += "<td><span style='font-weight:bold'>";
                    content += "Tipo Red:";
                    content += "</span></td>";
                    content += "<td class='text-left-popup'>";
                    content += campos[10];
                    content += "</td>";
                    content += "</tr>";
                }

                content += "</table>";
                if (grupo == "72") content += "<button id='btnObtenerFotosPuente'>Ver Fotos Puente</button>";
                if (esGrupo) {
                    content += "<div>";
                    content += "<button onclick='llamarBtnPopup(this)' value='' data-slide='primero'>&lt;&lt;</button>";
                    content += "<button onclick='llamarBtnPopup(this)' value='' data-slide='anterior'>&lt;</button>";
                    content += "<button onclick='llamarBtnPopup(this)' value='' data-slide='siguiente'>&gt;</button>";
                    content += "<button onclick='llamarBtnPopup(this)' value='' data-slide='ultimo'>&lt;&gt;</button>";
                    content += "</div>";
                }
                content += "</div>";

                L.popup().setLatLng(latlng).setContent(content).openOn(mapa);

                setTimeout(() => {
                    var btnObtenerFotosPuente = document.getElementById("btnObtenerFotosPuente");
                    if (btnObtenerFotosPuente != null) {
                        btnObtenerFotosPuente.onclick = function () {
                            listaCodFotosPteBas = [];
                            listaFotosPteBas = [];
                            contCodFotosPteBas = 0;
                            var html = "";
                            for (var i = 6; i < 11; i++) {
                                if (campos[i] != '') {
                                    listaCodFotosPteBas.push(campos[i]);
                                    html += "<button class='Pagina' data-pag='";
                                    html += i - 6;
                                    html += "'>";
                                    html += (i - 5);
                                    html += "</button>";
                                }
                            }
                            if (listaCodFotosPteBas.length > 0) {
                                divPopupContainer.style.display = "inline";
                                divPaginar.innerHTML = html;
                                configurarEventosPagina();
                                Http.get("Mapa/getFotoGrandePuenteBasico?idFoto=" + listaCodFotosPteBas[0], mostrarRptaFotoGrandePteBas, "blob");
                            }
                        }
                    }
                }, 2000);

            } else {
                dataPopup = [];
                var cabecera = data[0];
                var titulos = data[1].split("|");
                var contenido = data[2].split("|");
                var nroReg = contenido.length;
                var campo = "";
                for (var i = 0; i < nroReg; i++) {
                    campo = contenido[i].trim() + "|" + titulos[i];
                    dataPopup.push(campo);
                    campo = "";
                }
                content = armaPopupHTML(cabecera, 0, latlng.lat, latlng.lng);
                L.popup().setLatLng(latlng).setContent(content).openOn(mapa);
            }
        }
    }, "text");
    
}

function mostrarRptaAyudas(rpta) {
    if (rpta) {
        var lista = rpta.split("^");
        var nReg = lista.length;
        var listaOrdenacion = lista[0].split("¬");
        var listaEstadistica = lista[1];
        for (var i = 2; i < nReg; i++) {
            var campos = lista[i].split("¬");
            var grupos = campos[0].split("|");
            if (grupos == "") break;
            var control = campos[1];
            var etiqueta = campos[2];
            var valores = "";
            if (campos.length > 3 && campos[3] != "") valores = campos[3].split("~");
            var idGrupo = "";
            var nGrupos = grupos.length;
            for (var j = 0; j < nGrupos; j++) {
                idGrupo = grupos[j];
                if (!(idGrupo in filtroBusqueda)) {
                    filtroBusqueda[idGrupo] = [];
                    controlesBusqueda[idGrupo] = [];
                    valorBusqueda[idGrupo] = [];
                    comboBusqueda[idGrupo] = [];
                }
                filtroBusqueda[idGrupo].push(etiqueta);
                controlesBusqueda[idGrupo].push(control);
                valorBusqueda[idGrupo].push(valores);
                if (control.split("|")[0] == "C") {
                    comboBusqueda[idGrupo].push("");
                }
            }
        }
        if (listaOrdenacion != "") ordenarCampoCapas(listaOrdenacion);
        if (cargaStatLong == 0) {
            cargaStatLong = -1;
            estadisticas(listaEstadistica);
        }
        divContainerMensaje.style.display = "none";
    }
}

function ordenarCampoCapas(lista) {
    var nReg = lista.length;
    var idGrupo, registros = [];
    var nCampos;
    for (var i = 0; i < nReg; i++) {
        registros = lista[i].split('~');
        nCampos = registros.length;
        idGrupo = registros[0];
        ordenCampos[idGrupo] = [];
        for (var j = 1; j < nCampos; j++) {
            ordenCampos[idGrupo].push(registros[j]);
        }
    }
}

function sliderPie() {
    var divLeyenda = document.getElementById("divLeyenda");
    var iconLeg = document.getElementById("iconLeg");
    var estado = divLeyenda.style.display;
    if (estado == "table") {
        divLeyenda.style.display = "none";
        iconLeg.className = "icon-angle-up";
    } else {
        divLeyenda.style.display = "table";
        iconLeg.className = "icon-angle-down";
    }
}

function marcarCheck(checked, chk) {
    idsGrupos = [];
    desGrupos = [];
    chkLeyendas = [];    
    var li = chk.parentNode;
    idCheckSel = chk.id;
    chkSel = checked;
    marcarChecksHijos(li, checked);
    if (idsGrupos.length > 0) {
        viajesContador = 0;
        viajesTotal = idsGrupos.length;
        obtenerCapa();
    } else {
        var lstChecks = treeCapas.ObtenerListaChecks();
        crearBotonesCapas(lstChecks);
    }
    configurarEstadisticaGrupo();
    contarGeometrias();
}

function marcarChecksHijos(li, checked) {
    var nHijos = li.childNodes.length
    if (nHijos == 3) {
        var ul = li.childNodes[2];
        var lis = ul.childNodes;
        var nlis = lis.length;
        for (var i = 0; i < nlis; i++) {
            var li = lis[i];
            var chk = li.childNodes[0];
            chk.checked = checked;
            marcarChecksHijos(li, checked);
        }
    }
    else if (nHijos == 2) {
        var chk = li.childNodes[0];
        var idGrupo = chk.id;
        var span = li.childNodes[1];
        var desGrupo = span.innerText;
        var leyenda = document.getElementById("menuLeg" + idGrupo);
        if (checked) {
            if (!(idGrupo in grupos)) {
                idsGrupos.push(idGrupo);
                desGrupos.push(desGrupo);
            }
            else {
                grupos[idGrupo].addTo(mapa);
                chkLeyendas.push(idGrupo);
                if (leyenda != null) leyenda.style.display = "inline";
            }
            ordenGrupo.unshift(idGrupo);
        }
        else {
            if (idGrupo in grupos) {
                grupos[idGrupo].remove(mapa);
                chkLeyendas.push(idGrupo);
                if (leyenda != null) leyenda.style.display = "none";
            }
            var pos = ordenGrupo.indexOf(idGrupo);
            if (pos > -1) {
                ordenGrupo.splice(pos, 1);
            }
        }
    }
}

function configurarEstadisticaGrupo() {
    var id = idCheckSel;
    if (id == "10006" || id == "10013" || id == "10018") {
        var tb1 = document.getElementById("tb1" + id);
        if (tb1 != null) {
            if (chkSel) {
                tb1.style.display = "table-row-group";
            } else {
                tb1.style.display = "none";
            }
        }
        var tb2 = document.getElementById("tb2" + id);
        if (tb2 != null) {
            var filas = tb2.rows;
            var nFilas = filas.length - 1;
            if (chkSel) {
                tb2.style.display = "table-row-group";
                for (var i = 0; i < nFilas; i++) {
                    filas[i].style.display = "table-row";
                }
            } else {
                tb2.style.display = "none";
                for (var i = 0; i < nFilas; i++) {
                    filas[i].style.display = "none";
                }
            }
        }
    } else {
        var t = document.getElementById("t" + id);
        if (t != null) {
            if (chkSel) {
                t.style.display = "table-row";
            } else {
                t.style.display = "none";
            }
        }
    }

    var chkAsfaltado = document.getElementById("11");
    var chkSolucionBasica = document.getElementById("12");
    var chkAfirmado = document.getElementById("13");
    var chkSinAfirmar = document.getElementById("14");
    var chkTrocha = document.getElementById("15");
    var chkProyectadoSR = document.getElementById("16");

    var chkBuena = document.getElementById("17");
    var chkRegular = document.getElementById("18");
    var chkMala = document.getElementById("19");
    var chkProyectadoEstado = document.getElementById("20");

    var chkExistenteAutopista = document.getElementById("21");
    var chkProyectadoAutopista = document.getElementById("22");

    var trExistenteSR = document.getElementById("t1000");
    var trPavimentada = document.getElementById("t900");
    var trNoPavimentada = document.getElementById("t800");

    var trExistenteESTADO = document.getElementById("t1001");
    var trTotalSR = document.getElementById("t2000");
    var trTotalAutopista = document.getElementById("t2002");

    var trAsfaltado = document.getElementById("t11");
    var trSolucionBasica = document.getElementById("t12");
    var trAfirmado = document.getElementById("t13");
    var trSinAfirmar = document.getElementById("t14");
    var trTrocha = document.getElementById("t15");
    var trProyectadoSR = document.getElementById("t16");

    var trBuena = document.getElementById("t17");
    var trRegular = document.getElementById("t18");
    var trMala = document.getElementById("t19");
    var trProyectadoEstado = document.getElementById("t20");

    var trExistenteAutopista = document.getElementById("t21");
    var trProyectadoAutopista = document.getElementById("t22");

    if (trExistenteSR != null && trPavimentada != null && trNoPavimentada != null) {
        if (chkAsfaltado.checked || chkSolucionBasica.checked) {
            trExistenteSR.style.display = "table-row";
            trPavimentada.style.display = "table-row";
        }
        var filasPavimentado = [];
        filasPavimentado.push(trAsfaltado);
        filasPavimentado.push(trSolucionBasica);
        var flagsPavimentado = [];
        if (chkAsfaltado.checked && !chkSolucionBasica.checked) {
            trPavimentada.style.display = "table-row";
            flagsPavimentado.push("1");
            flagsPavimentado.push("0");
        }
        if (!chkAsfaltado.checked && chkSolucionBasica.checked) {
            trPavimentada.style.display = "table-row";
            flagsPavimentado.push("0");
            flagsPavimentado.push("1");
        }
        if (chkAsfaltado.checked && chkSolucionBasica.checked) {
            trPavimentada.style.display = "table-row";
            flagsPavimentado.push("1");
            flagsPavimentado.push("1");
        }
        calcularSumaEstadistica(filasPavimentado, flagsPavimentado, trPavimentada);

        var filasNOPavimentado = [];
        filasNOPavimentado.push(trAfirmado);
        filasNOPavimentado.push(trSinAfirmar);
        filasNOPavimentado.push(trTrocha);
        var flagsNOPavimentado = [];
        if (chkAfirmado.checked && chkSinAfirmar.checked && chkTrocha.checked) {
            trNoPavimentada.style.display = "table-row";
            flagsNOPavimentado.push("1");
            flagsNOPavimentado.push("1");
            flagsNOPavimentado.push("1");
        }
        if (!chkAfirmado.checked && chkSinAfirmar.checked && chkTrocha.checked) {
            trNoPavimentada.style.display = "table-row";
            flagsNOPavimentado.push("0");
            flagsNOPavimentado.push("1");
            flagsNOPavimentado.push("1");
        }
        if (!chkAfirmado.checked && !chkSinAfirmar.checked && chkTrocha.checked) {
            trNoPavimentada.style.display = "table-row";
            flagsNOPavimentado.push("0");
            flagsNOPavimentado.push("0");
            flagsNOPavimentado.push("1");
        }
        if (chkAfirmado.checked && !chkSinAfirmar.checked && chkTrocha.checked) {
            trNoPavimentada.style.display = "table-row";
            flagsNOPavimentado.push("1");
            flagsNOPavimentado.push("0");
            flagsNOPavimentado.push("1");
        }
        if (chkAfirmado.checked && !chkSinAfirmar.checked && !chkTrocha.checked) {
            trNoPavimentada.style.display = "table-row";
            flagsNOPavimentado.push("1");
            flagsNOPavimentado.push("0");
            flagsNOPavimentado.push("0");
        }
        if (!chkAfirmado.checked && chkSinAfirmar.checked && !chkTrocha.checked) {
            trNoPavimentada.style.display = "table-row";
            flagsNOPavimentado.push("0");
            flagsNOPavimentado.push("1");
            flagsNOPavimentado.push("0");
        }
        if (chkAfirmado.checked && chkSinAfirmar.checked && !chkTrocha.checked) {
            trNoPavimentada.style.display = "table-row";
            flagsNOPavimentado.push("1");
            flagsNOPavimentado.push("1");
            flagsNOPavimentado.push("0");
        }
        calcularSumaEstadistica(filasNOPavimentado, flagsNOPavimentado, trNoPavimentada);

        var filasEstado = [];
        filasEstado.push(trBuena);
        filasEstado.push(trRegular);
        filasEstado.push(trMala);
        var flagsEstado = [];
        if (chkBuena.checked && chkRegular.checked && chkMala.checked) {
            trExistenteESTADO.style.display = "table-row";
            flagsEstado.push("1");
            flagsEstado.push("1");
            flagsEstado.push("1");
        }
        if (!chkBuena.checked && chkRegular.checked && chkMala.checked) {
            trExistenteESTADO.style.display = "table-row";
            flagsEstado.push("0");
            flagsEstado.push("1");
            flagsEstado.push("1");
        }
        if (!chkBuena.checked && !chkRegular.checked && chkMala.checked) {
            trExistenteESTADO.style.display = "table-row";
            flagsEstado.push("0");
            flagsEstado.push("0");
            flagsEstado.push("1");
        }
        if (chkBuena.checked && !chkRegular.checked && chkMala.checked) {
            trExistenteESTADO.style.display = "table-row";
            flagsEstado.push("1");
            flagsEstado.push("0");
            flagsEstado.push("1");
        }
        if (chkBuena.checked && !chkRegular.checked && !chkMala.checked) {
            trExistenteESTADO.style.display = "table-row";
            flagsEstado.push("1");
            flagsEstado.push("0");
            flagsEstado.push("0");
        }
        if (!chkBuena.checked && chkRegular.checked && !chkMala.checked) {
            trExistenteESTADO.style.display = "table-row";
            flagsEstado.push("0");
            flagsEstado.push("1");
            flagsEstado.push("0");
        }
        if (chkBuena.checked && chkRegular.checked && !chkMala.checked) {
            trExistenteESTADO.style.display = "table-row";
            flagsEstado.push("1");
            flagsEstado.push("1");
            flagsEstado.push("0");
        }
        calcularSumaEstadistica(filasEstado, flagsEstado, trExistenteESTADO);

        var filasAutopista = [];
        filasAutopista.push(trExistenteAutopista);
        filasAutopista.push(trProyectadoAutopista);
        var flagsAutopista = [];
        if (chkExistenteAutopista.checked && !chkProyectadoAutopista.checked) {
            trTotalAutopista.style.display = "table-row";
            flagsAutopista.push("1");
            flagsAutopista.push("0");
            trExistenteAutopista.cells[4].innerText = "100";
            trExistenteAutopista.cells[6].innerText = "100";
            trExistenteAutopista.cells[8].innerText = "100";
        }
        if (!chkExistenteAutopista.checked && chkProyectadoAutopista.checked) {
            trTotalAutopista.style.display = "table-row";
            flagsAutopista.push("0");
            flagsAutopista.push("1");
            trProyectadoAutopista.cells[4].innerText = "100";
            trProyectadoAutopista.cells[6].innerText = "100";
            trProyectadoAutopista.cells[8].innerText = "100";
        }
        if (chkExistenteAutopista.checked && chkProyectadoAutopista.checked) {
            trTotalAutopista.style.display = "table-row";
            flagsAutopista.push("1");
            flagsAutopista.push("1");
        }
        calcularSumaEstadistica(filasAutopista, flagsAutopista, trTotalAutopista);

        if (chkExistenteAutopista.checked && chkProyectadoAutopista.checked) {
            var valExistenteAutopista1 = +trExistenteAutopista.cells[3].innerText;
            var valProyectadaAutopista1 = +trProyectadoAutopista.cells[3].innerText;
            var valTotalAutopista1 = +trTotalAutopista.cells[3].innerText;
            var porcExistenteAutopista1 = Math.floor((valExistenteAutopista1 / valTotalAutopista1) * 100);
            var porcProyectadaAutopista1 = Math.floor((valProyectadaAutopista1 / valTotalAutopista1) * 100);
            trExistenteAutopista.cells[4].innerText = porcExistenteAutopista1;
            trProyectadoAutopista.cells[4].innerText = porcProyectadaAutopista1;

            var valExistenteAutopista2 = +trExistenteAutopista.cells[5].innerText;
            var valProyectadaAutopista2 = +trProyectadoAutopista.cells[5].innerText;
            var valTotalAutopista2 = +trTotalAutopista.cells[5].innerText;
            var porcExistenteAutopista2 = Math.floor((valExistenteAutopista2 / valTotalAutopista2) * 100);
            var porcProyectadaAutopista2 = Math.floor((valProyectadaAutopista2 / valTotalAutopista2) * 100);
            trExistenteAutopista.cells[6].innerText = porcExistenteAutopista2;
            trProyectadoAutopista.cells[6].innerText = porcProyectadaAutopista2;

            var valExistenteAutopista3 = +trExistenteAutopista.cells[7].innerText;
            var valProyectadaAutopista3 = +trProyectadoAutopista.cells[7].innerText;
            var valTotalAutopista3 = +trTotalAutopista.cells[7].innerText;
            var porcExistenteAutopista3 = Math.floor((valExistenteAutopista3 / valTotalAutopista3) * 100);
            var porcProyectadaAutopista3 = Math.floor((valProyectadaAutopista3 / valTotalAutopista3) * 100);
            trExistenteAutopista.cells[8].innerText = porcExistenteAutopista3;
            trProyectadoAutopista.cells[8].innerText = porcProyectadaAutopista3;
        }

        var boolExistenteEstado = (chkBuena.checked || chkRegular.checked || chkMala.checked);
        var trTotalEstado = document.getElementById("t2001");
        if (trTotalEstado != null && trProyectadoEstado != null) {
            var filasTotalEstado = [];
            filasTotalEstado.push(trExistenteESTADO);
            filasTotalEstado.push(trProyectadoEstado);
            var flagsTotalEstado = [];
            if (boolExistenteEstado && !chkProyectadoEstado.checked) {
                trTotalEstado.style.display = "table-row";
                flagsTotalEstado.push("1");
                flagsTotalEstado.push("0");
            }
            if (!boolExistenteEstado && chkProyectadoEstado.checked) {
                trTotalEstado.style.display = "table-row";
                flagsTotalEstado.push("0");
                flagsTotalEstado.push("1");
            }
            if (boolExistenteEstado && chkProyectadoEstado.checked) {
                trTotalEstado.style.display = "table-row";
                flagsTotalEstado.push("1");
                flagsTotalEstado.push("1");
            }
            calcularSumaEstadistica(filasTotalEstado, flagsTotalEstado, trTotalEstado);
            cambiarCeldasPorc(trProyectadoEstado, "");
            cambiarCeldasPorc(trExistenteESTADO, "100");
            if (chkBuena.checked && !chkRegular.checked && !chkMala.checked) {
                cambiarCeldasPorc(trBuena, "100");
            }
            if (!chkBuena.checked && chkRegular.checked && !chkMala.checked) {
                cambiarCeldasPorc(trRegular, "100");
            }
            if (!chkBuena.checked && !chkRegular.checked && chkMala.checked) {
                cambiarCeldasPorc(trMala, "100");
            }

            var valBuena1 = +trBuena.cells[3].innerText;
            var valRegular1 = +trRegular.cells[3].innerText;
            var valMala1 = +trMala.cells[3].innerText;
            var valTotalEstado1 = +trTotalEstado.cells[3].innerText;
            var porcBuena1 = Math.floor((valBuena1 / valTotalEstado1) * 100);
            var porcRegular1 = Math.floor((valRegular1 / valTotalEstado1) * 100);
            var porcMala1 = Math.floor((valMala1 / valTotalEstado1) * 100);
            trBuena.cells[4].innerText = porcBuena1;
            trRegular.cells[4].innerText = porcRegular1;
            trMala.cells[4].innerText = porcMala1;

            var valBuena2 = +trBuena.cells[5].innerText;
            var valRegular2 = +trRegular.cells[5].innerText;
            var valMala2 = +trMala.cells[5].innerText;
            var valTotalEstado2 = +trTotalEstado.cells[5].innerText;
            var porcBuena2 = Math.floor((valBuena2 / valTotalEstado2) * 100);
            var porcRegular2 = Math.floor((valRegular2 / valTotalEstado2) * 100);
            var porcMala2 = Math.floor((valMala2 / valTotalEstado2) * 100);
            trBuena.cells[6].innerText = porcBuena2;
            trRegular.cells[6].innerText = porcRegular2;
            trMala.cells[6].innerText = porcMala2;

            var valBuena3 = +trBuena.cells[7].innerText;
            var valRegular3 = +trRegular.cells[7].innerText;
            var valMala3 = +trMala.cells[7].innerText;
            var valTotalEstado3 = +trTotalEstado.cells[7].innerText;
            var porcBuena3 = Math.floor((valBuena3 / valTotalEstado3) * 100);
            var porcRegular3 = Math.floor((valRegular3 / valTotalEstado3) * 100);
            var porcMala3 = Math.floor((valMala3 / valTotalEstado3) * 100);
            trBuena.cells[8].innerText = porcBuena3;
            trRegular.cells[8].innerText = porcRegular3;
            trMala.cells[8].innerText = porcMala3;
        }

        var boolPavimentado = (chkAsfaltado.checked || chkSolucionBasica.checked);
        var boolNoPavimentado = (chkAfirmado.checked || chkSinAfirmar.checked || chkTrocha.checked);
        if (trExistenteSR != null) {
            var filasExistenteSR = [];
            filasExistenteSR.push(trPavimentada);
            filasExistenteSR.push(trNoPavimentada);
            var flagsEstadoSR = [];
            if (boolPavimentado && !boolNoPavimentado) {
                trExistenteSR.style.display = "table-row";
                flagsEstadoSR.push("1");
                flagsEstadoSR.push("0");
            }
            if (!boolPavimentado && boolNoPavimentado) {
                trExistenteSR.style.display = "table-row";
                flagsEstadoSR.push("0");
                flagsEstadoSR.push("1");
            }
            if (boolPavimentado && boolNoPavimentado) {
                trExistenteSR.style.display = "table-row";
                flagsEstadoSR.push("1");
                flagsEstadoSR.push("1");
            }
            calcularSumaEstadistica(filasExistenteSR, flagsEstadoSR, trExistenteSR);
        }

        var boolExistenteSR = (chkAsfaltado.checked || chkSolucionBasica.checked || chkAfirmado.checked || chkSinAfirmar.checked || chkTrocha.checked);
        if (trTotalSR != null && trProyectadoSR != null) {
            var filasTotalSR = [];
            filasTotalSR.push(trExistenteSR);
            filasTotalSR.push(trProyectadoSR);
            var flagsTotalSR = [];
            if (boolExistenteSR && !chkProyectadoSR.checked) {
                trTotalSR.style.display = "table-row";
                flagsTotalSR.push("1");
                flagsTotalSR.push("0");
            }
            if (!boolExistenteSR && chkProyectadoSR.checked) {
                trTotalSR.style.display = "table-row";
                flagsTotalSR.push("0");
                flagsTotalSR.push("1");
            }
            if (boolExistenteSR && chkProyectadoSR.checked) {
                trTotalSR.style.display = "table-row";
                flagsTotalSR.push("1");
                flagsTotalSR.push("1");
            }
            calcularSumaEstadistica(filasTotalSR, flagsTotalSR, trTotalSR);
            cambiarCeldasPorc(trProyectadoSR, "");
            cambiarCeldasPorc(trTotalSR, "");
            cambiarCeldasPorc(trExistenteSR, "100");
            if (chkAsfaltado.checked && !chkSolucionBasica.checked && !chkAfirmado.checked && !chkSinAfirmar.checked && !chkTrocha.checked) {
                cambiarCeldasPorc(trAsfaltado, "100");
                cambiarCeldasPorc(trPavimentada, "100");
            }
            if (!chkAsfaltado.checked && chkSolucionBasica.checked && !chkAfirmado.checked && !chkSinAfirmar.checked && !chkTrocha.checked) {
                cambiarCeldasPorc(trSolucionBasica, "100");
                cambiarCeldasPorc(trPavimentada, "100");
            }
            if (!chkAsfaltado.checked && !chkSolucionBasica.checked && chkAfirmado.checked && !chkSinAfirmar.checked && !chkTrocha.checked) {
                cambiarCeldasPorc(trAfirmado, "100");
                cambiarCeldasPorc(trNoPavimentada, "100");
            }
            if (!chkAsfaltado.checked && !chkSolucionBasica.checked && !chkAfirmado.checked && chkSinAfirmar.checked && !chkTrocha.checked) {
                cambiarCeldasPorc(trSinAfirmar, "100");
                cambiarCeldasPorc(trNoPavimentada, "100");
            }
            if (!chkAsfaltado.checked && !chkSolucionBasica.checked && !chkAfirmado.checked && !chkSinAfirmar.checked && chkTrocha.checked) {
                cambiarCeldasPorc(trTrocha, "100");
                cambiarCeldasPorc(trNoPavimentada, "100");
            }

            var valAsfaltado1 = +trAsfaltado.cells[3].innerText;
            var valSolucionBasica1 = +trSolucionBasica.cells[3].innerText;
            var valAfirmado1 = +trAfirmado.cells[3].innerText;
            var valSinAfirmar1 = +trSinAfirmar.cells[3].innerText;
            var valTrocha1 = +trTrocha.cells[3].innerText;
            var valPavimentado1 = +trPavimentada.cells[3].innerText;
            var valNoPavimentado1 = +trNoPavimentada.cells[3].innerText;
            var valTotalSR1 = +trExistenteSR.cells[3].innerText;
            var porcAsfaltado1 = Math.floor((valAsfaltado1 / valTotalSR1) * 100);
            var porcSolucionBasica1 = Math.floor((valSolucionBasica1 / valTotalSR1) * 100);
            var porcAfirmado1 = Math.floor((valAfirmado1 / valTotalSR1) * 100);
            var porcSinAfirmar1 = Math.floor((valSinAfirmar1 / valTotalSR1) * 100);
            var porcTrocha1 = Math.floor((valTrocha1 / valTotalSR1) * 100);
            var porcPavimentado1 = Math.floor((valPavimentado1 / valTotalSR1) * 100);
            var porcNoPavimentado1 = Math.floor((valNoPavimentado1 / valTotalSR1) * 100);
            trAsfaltado.cells[4].innerText = porcAsfaltado1;
            trSolucionBasica.cells[4].innerText = porcSolucionBasica1;
            trAfirmado.cells[4].innerText = porcAfirmado1;
            trSinAfirmar.cells[4].innerText = porcSinAfirmar1;
            trTrocha.cells[4].innerText = porcTrocha1;
            trPavimentada.cells[4].innerText = porcPavimentado1;
            trNoPavimentada.cells[4].innerText = porcNoPavimentado1;

            var valAsfaltado2 = +trAsfaltado.cells[5].innerText;
            var valSolucionBasica2 = +trSolucionBasica.cells[5].innerText;
            var valAfirmado2 = +trAfirmado.cells[5].innerText;
            var valSinAfirmar2 = +trSinAfirmar.cells[5].innerText;
            var valTrocha2 = +trTrocha.cells[5].innerText;
            var valPavimentado2 = +trPavimentada.cells[5].innerText;
            var valNoPavimentado2 = +trNoPavimentada.cells[5].innerText;
            var valTotalSR2 = +trExistenteSR.cells[5].innerText;
            var porcAsfaltado2 = Math.floor((valAsfaltado2 / valTotalSR2) * 100);
            var porcSolucionBasica2 = Math.floor((valSolucionBasica2 / valTotalSR2) * 100);
            var porcAfirmado2 = Math.floor((valAfirmado2 / valTotalSR2) * 100);
            var porcSinAfirmar2 = Math.floor((valSinAfirmar2 / valTotalSR2) * 100);
            var porcTrocha2 = Math.floor((valTrocha2 / valTotalSR2) * 100);
            var porcPavimentado2 = Math.floor((valPavimentado2 / valTotalSR2) * 100);
            var porcNoPavimentado2 = Math.floor((valNoPavimentado2 / valTotalSR2) * 100);
            trAsfaltado.cells[6].innerText = porcAsfaltado2;
            trSolucionBasica.cells[6].innerText = porcSolucionBasica2;
            trAfirmado.cells[6].innerText = porcAfirmado2;
            trSinAfirmar.cells[6].innerText = porcSinAfirmar2;
            trTrocha.cells[6].innerText = porcTrocha2;
            trPavimentada.cells[6].innerText = porcPavimentado2;
            trNoPavimentada.cells[6].innerText = porcNoPavimentado2;

            var valAsfaltado3 = +trAsfaltado.cells[7].innerText;
            var valSolucionBasica3 = +trSolucionBasica.cells[7].innerText;
            var valAfirmado3 = +trAfirmado.cells[7].innerText;
            var valSinAfirmar3 = +trSinAfirmar.cells[7].innerText;
            var valTrocha3 = +trTrocha.cells[7].innerText;
            var valPavimentado3 = +trPavimentada.cells[7].innerText;
            var valNoPavimentado3 = +trNoPavimentada.cells[7].innerText;
            var valTotalSR3 = +trExistenteSR.cells[7].innerText;
            var porcAsfaltado3 = Math.floor((valAsfaltado3 / valTotalSR3) * 100);
            var porcSolucionBasica3 = Math.floor((valSolucionBasica3 / valTotalSR3) * 100);
            var porcAfirmado3 = Math.floor((valAfirmado3 / valTotalSR3) * 100);
            var porcSinAfirmar3 = Math.floor((valSinAfirmar3 / valTotalSR3) * 100);
            var porcTrocha3 = Math.floor((valTrocha3 / valTotalSR3) * 100);
            var porcPavimentado3 = Math.floor((valPavimentado3 / valTotalSR3) * 100);
            var porcNoPavimentado3 = Math.floor((valNoPavimentado3 / valTotalSR3) * 100);
            trAsfaltado.cells[8].innerText = porcAsfaltado3;
            trSolucionBasica.cells[8].innerText = porcSolucionBasica3;
            trAfirmado.cells[8].innerText = porcAfirmado3;
            trSinAfirmar.cells[8].innerText = porcSinAfirmar3;
            trTrocha.cells[8].innerText = porcTrocha3;
            trPavimentada.cells[8].innerText = porcPavimentado3;
            trNoPavimentada.cells[8].innerText = porcNoPavimentado3;
        }

        var sinPavimento = !chkAsfaltado.checked && !chkSolucionBasica.checked;
        if (sinPavimento) {
            trPavimentada.style.display = "none";
        }

        if (chkAfirmado.checked || chkSinAfirmar.checked || chkTrocha.checked) {
            trExistenteSR.style.display = "table-row";
            trNoPavimentada.style.display = "table-row";
        }
        var sinNoPavimento = !chkAfirmado.checked && !chkSinAfirmar.checked && !chkTrocha.checked;
        if (sinNoPavimento) {
            trNoPavimentada.style.display = "none";
        }

        var sinExistenteSR = sinPavimento && sinNoPavimento;
        if (sinExistenteSR) {
            trExistenteSR.style.display = "none";
        } else {
            trExistenteSR.style.display = "table-row";
        }

        var sinSR = sinExistenteSR && !chkProyectadoSR.checked;
        if (sinSR) {
            ocultarEstadisticaGrupo("10006");
        } else {
            mostrarEstadisticaGrupo("10006");
        }

    }

    if (trExistenteESTADO != null) {
        if (chkBuena.checked || chkRegular.checked || chkMala.checked) {
            trExistenteESTADO.style.display = "table-row";
        }
        if (!chkBuena.checked && !chkRegular.checked && !chkMala.checked) {
            trExistenteESTADO.style.display = "none";
        }
        if (!chkBuena.checked && !chkRegular.checked && !chkMala.checked && !chkProyectadoEstado.checked) {
            ocultarEstadisticaGrupo("10013");
        } else {
            mostrarEstadisticaGrupo("10013");
        }
    }

    if (trTotalAutopista != null) {
        if (!chkExistenteAutopista.checked && !chkProyectadoAutopista.checked) {
            ocultarEstadisticaGrupo("10018");
        } else {
            mostrarEstadisticaGrupo("10018");
        }
    }
    
}

function calcularSumaEstadistica(filas, flags, filaSuma) {
    var nFilas = filas.length;
    var nCols = filas[0].cells.length;
    var suma = {};
    for (var j = 1; j < nCols; j++) {
        suma[j.toString()] = 0;
    }
    for (var i = 0; i < nFilas; i++) {
        var nCols = filas[i].cells.length;
        var valor = 0;
        for (var j = 1; j < nCols; j++) {
            if (flags[i] == "1") {
                valor = +filas[i].cells[j].innerText;
                suma[j.toString()] += valor;
            }
        }
    }

    var nCols = filaSuma.cells.length;
    for (var j = 1; j < nCols; j++) {
        filaSuma.cells[j].innerText = suma[j.toString()];
    }
    cambiarCeldasPorc(filaSuma,"");
}

function cambiarCeldasPorc(fila, valor) {
    fila.cells[4].innerText = valor;
    fila.cells[6].innerText = valor;
    fila.cells[8].innerText = valor;
}

function bblSort(arr) {
    for (var i = 0; i < arr.length; i++) {
        for (var j = 0; j < (arr.length - i - 1); j++) {
            if (arr[j] > arr[j + 1]) {
                var temp = arr[j]
                arr[j] = arr[j + 1]
                arr[j + 1] = temp
            }
        }
    }
    return arr;
}

function obtenerCapa() {
    divContainerMensaje.style.display = "inline";
    var idGrupo = idsGrupos[viajesContador];    
    Http.get("Mapa/listarCoordenadasGrupo?idGrupo=" + idGrupo, mostrarRptaGrupo, "text");
}

function obtenerCapaAyudas() {
    var nGrupos = idsGrupos.length;
    var idGrupo = cargaStatLong + "|";
    for (var i = 0; i < nGrupos; i++) {
        idGrupo += idsGrupos[i];
        if (i != nGrupos -1)idGrupo += "|";
    }
    Http.get("Mapa/listarCoordenadasAyuda?idGrupo=" + idGrupo, mostrarRptaAyudas, "text");
}

function rptImagenPuenteBasico(rpta) {
    if (rpta.size > 0) {
        imgPuente.src = URL.createObjectURL(rpta);
    }
}

function traerDatosGeom(idGrupo, idLayer, latlng) {
    var dato = "";
    dato = idGrupo + "|" + idLayer;
    Http.get("Mapa/listarDatosCapasVial?dato=" + dato, function (rpta) {
        if (rpta) {
            var content = "";
            var data = rpta.split("~");
            if (data[1] == undefined) {
                var lista = data[0].split("|");
                var tipoPopup = lista[0];
                if (tipoPopup == "1") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Codigo de ruta: </b>" + lista[2];
                    content += "<br>";
                    content += "<b>Nombre de ruta: </b>" + lista[3];
                    content += "<br>";
                    content += "<b>Inicio: </b>" + lista[4];
                    content += "<b> Final: </b>" + lista[5];
                    content += "<b> Longitud: </b>" + lista[6];
                    content += "<br>";
                    content += "<b>Superficie: </b>" + lista[7];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[8];
                    content += "<br>";
                    content += "<b>Eje vial: </b>" + lista[9];
                    content += "<br>";
                    content += "<b>Departamento: </b>" + lista[10];
                    content += "<br>";
                    content += "<b>Administracion: </b>" + lista[11];
                    content += "<br>";
                    content += "<b>Corredor Logistico: </b>" + lista[12];
                }
                if (tipoPopup == "2") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Codigo de ruta: </b>" + lista[2];
                    content += "<br>";
                    content += "<b>Nombre de ruta: </b>" + lista[3];
                    content += "<br>";
                    content += "<b>Longitud: </b>" + lista[4];
                    content += "<br>";
                    content += "<b>Superficie: </b>" + lista[5];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[6];
                    content += "<br>";
                    content += "<b>Eje vial: </b>" + lista[7];
                    content += "<br>";
                    content += "<b>Departamento: </b>" + lista[8];
                    content += "<br>";
                    content += "<b>Administracion: </b>" + lista[9];
                }
                if (tipoPopup == "3") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<br>";
                    content += "<b>Ruta (ahora): </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Longitud: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Documento: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Tipo: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Tipo Red: </b>" + lista[0];
                }
                if (tipoPopup == "4") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Tipo administracion: </b>" + lista[2];
                    content += "<br>";
                    content += "<b>Nivel de intervencion: </b>" + lista[3];
                    content += "<br>";
                    content += "<b>Proyecto CUI/producto: </b>" + lista[4];
                    content += "<br>";
                    content += "<b>Infraestructura: </b>" + lista[5];
                    content += "<br>";
                    content += "<b>PFIS: </b>" + lista[6];
                    content += "<br>";
                    content += "<b>Etapa: </b>" + lista[7];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[8];
                    content += "<br>";
                    content += "<b>Nro. de Contrato: </b>" + lista[9];
                    content += "<br>";
                    content += "<b>Plazo Inicio: </b>" + lista[10];
                    content += "<b> / Fin: </b>" + lista[11];
                    content += "<b> Longitud: </b>" + lista[12];
                    content += "<br>";
                    content += "<b>Avance fisico (%): </b>" + lista[13];
                }
                if (tipoPopup == "5") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Tipo administracion: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Nivel de intervencion: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Proyecto CUI/producto: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Infraestructura: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>PFIS: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Etapa: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Nro. de Contrato: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Inicio: </b>" + lista[0];
                    content += "<b> Fin: </b>" + lista[0];
                    content += "<b> Longitud: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Avance fisico (%): </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Arranca Peru: </b>" + lista[0];
                }
                if (tipoPopup == "6") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Tipo administracion: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Nivel de intervencion: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Proyecto CUI/producto: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Infraestructura: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>PFIS: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Etapa: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Nro. de Contrato: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Inicio: </b>" + lista[0];
                    content += "<b> Fin: </b>" + lista[0];
                    content += "<b> Longitud: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Avance fisico (%): </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Tipo CNS: </b>" + lista[0];
                }
                if (tipoPopup == "7") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Nombre: </b>" + lista[2];
                    content += "<br>";
                    content += "<b>Estado de la concesion: </b>" + lista[3];
                    content += "<br>";
                    content += "<b>Administrado: </b>" + lista[4];
                    content += "<br>";
                    content += "<b>Tramo: </b>" + lista[5];
                    content += "<br>";
                    content += "<b>Longitud total: </b>" + lista[6];
                    content += "<br>";
                    content += "<b>Departamento: </b>" + lista[7];
                    content += "<br>";
                    content += "<b>Tipo de superficie: </b>" + lista[8];
                    content += "<br>";
                    content += "<b>Condicion: </b>" + lista[9];
                    content += "<br>";
                    content += "<b>Administracion: </b>" + lista[10];
                    content += "<br>";
                    content += "<b>Codigo de Ruta: </b>" + lista[11];
                    content += "<br>";
                    content += "<b>Inicio: </b>" + lista[12];
                    content += "<b> Fin: </b>" + lista[13];
                    content += "<b> Longitud total: </b>" + lista[14];
                }
                if (tipoPopup == "8") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Codigo puente: </b>" + lista[2];
                    content += "<br>";
                    content += "<b>Nombre: </b>" + lista[3];
                    content += "<br>";
                    content += "<b>Tipo: </b>" + lista[4];
                    content += "<br>";
                    content += "<b>Tipo definitivo: </b>" + lista[5];
                    content += "<br>";
                    content += "<b>Fase: </b>" + lista[6];
                    content += "<br>";
                    content += "<b>PFIS: </b>" + lista[7];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[8];
                    content += "<br>";
                    content += "<b>Programa: </b>" + lista[9];
                    content += "<br>";
                    content += "<b>UBIGEO: </b>" + lista[10];
                }
                if (tipoPopup == "9") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Nombre: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Departamento: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Latitud, Longitud: </b>" + lista[0];
                }
                if (tipoPopup == "10") {
                    content += "<span style='font-weight:bold;color:orange'>" + lista[1] + "</span><br>";
                    content += "<b>Codigo PFIS: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Codigo PFIS factibilidad: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Codigo PFIS definitivo: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Codigo PFIS obra: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Codigo SNIP: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Nombre: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Tipo: </b>" + lista[0];
                    content += "<br>";
                    content += "<b>Estado: </b>" + lista[0];
                }
            } else {
                dataPopup = [];
                var cabecera = data[0];
                var titulos = data[1].split("|");
                var contenido = data[2].split("|");
                var nroReg = contenido.length;
                var campo = "";
                for (var i = 0; i < nroReg; i++) {
                    campo = contenido[i].trim() + "|" + titulos[i];
                    dataPopup.push(campo);
                    campo = "";
                }
                var latitud, longitud;
                if (latlng.lat == undefined) latitud = latlng[0];
                else latitud = latlng.lat;
                if (latlng.lng == undefined) longitud = latlng[1];
                else longitud = latlng.lng;

                esGrupo = false;
                content = armaPopupHTML(cabecera, 0, latitud, longitud);
            }

            L.popup().setLatLng(latlng).setContent(content).openOn(mapa);
        }
    }, "text");
}

function armaPopupHTML(titulo, eServ, lat, lng) {
    var campos = [];
    var html = "";
    var nroReg = dataPopup.length;
    if (nroReg > 0) {
        html += "<div>";
        if (esGrupo) {
            html += "<div><span>";
            html += indiceClusterMarkers + 1;
            html += " / ";
            html += clusterMarkers.length;
            html += "</span></div>";
        }
        html += "<strong style='font-size:14px;font-weight:bold'>";
        html += titulo;
        html += "</strong>";
        html += "</div>";
        html += "<div class='container__separator'></div>";
        html += "<div style='height:300px;overflow:auto'>";
        html += "<table style='height:300px;overflow-y:scroll'>";
        html += "<tbody>";
        for (var i = 0; i < nroReg; i++) {
            campos = dataPopup[i].split("|");
            html += "<tr>";
            html += "<td>";
            html += "<strong>";
            html += campos[1];
            html += "</strong>";
            html += "</td>";
            html += "<td>";
            html += (eServ == 1 ? "{" : "");
            html += campos[0].trim();
            html += (eServ == 1 ? "}" : "");
            html += "</td>";
            html += "</tr>";
            campos = [];
        }
        html += "</tbody>";
        html += "</table>";
        if (esGrupo) {
            html += "<div>";
            html += "<button onclick='llamarBtnPopup(this)' value='' data-slide='primero'>&lt;&lt;</button>";
            html += "<button onclick='llamarBtnPopup(this)' value='' data-slide='anterior'>&lt;</button>";
            html += "<button onclick='llamarBtnPopup(this)' value='' data-slide='siguiente'>&gt;</button>";
            html += "<button onclick='llamarBtnPopup(this)' value='' data-slide='ultimo'>&lt;&gt;</button>";
            html += "</div>";
        }
        html += "</div>";
    }
    return html;
}

function llamarBtnPopup(obj) {
    var estado = obj.getAttribute("data-slide");
    switch (estado) {
        case "primero":
            indiceClusterMarkers = 0;
            popupCirculo(clusterMarkers[indiceClusterMarkers], null);
            break;
        case "anterior":
            if (indiceClusterMarkers > 0) {
                indiceClusterMarkers--;
                popupCirculo(clusterMarkers[indiceClusterMarkers], null);
            }
            break;
        case "siguiente":
            if (indiceClusterMarkers < clusterMarkers.length) {
                indiceClusterMarkers++;
                popupCirculo(clusterMarkers[indiceClusterMarkers], null);
            }
            break;
        case "ultimo":
            indiceClusterMarkers = clusterMarkers.length - 1;
            popupCirculo(clusterMarkers[indiceClusterMarkers], null);
            break;
    }
}

function onChangeBaseMap(capaMapa) {
    mapaDefault.remove(mapa);
    googleHybrid.remove(mapa);
    googleStreets.remove(mapa);
    topmapa.remove(mapa);
    googleSat.remove(mapa);
    googleTerrain.remove(mapa);
    osm_wms.remove(mapa);
    memomaps.remove(mapa);

    switch (capaMapa) {
        case "satellite":
            mapaDefault.addTo(mapa);
            break;
        case "hybrid":
            googleHybrid.addTo(mapa);
            break;
        case "streets":
            googleStreets.addTo(mapa);
            break;
        case "topo":
            topmapa.addTo(mapa);
            break;
        case "gray":
            googleSat.addTo(mapa);
            break;
        case "dark-gray":
            googleTerrain.addTo(mapa);
            break;
        case "oceans":
            osm_wms.addTo(mapa);
            break;
        case "osm":
            memomaps.addTo(mapa);
            break;
    }
}

function mapasBasesCapas() {
    googleStreets = new L.LayerGroup();
    googleHybrid = new L.LayerGroup();
    googleSat = new L.LayerGroup();
    googleTerrain = new L.LayerGroup();
    osm_wms = new L.LayerGroup();
    memomaps = new L.LayerGroup();
    topmapa = new L.LayerGroup();
    toner = new L.LayerGroup();

    googleStreets = L.tileLayer('http://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 18,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    googleHybrid = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    googleSat = L.tileLayer('http://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        maxZoom: 18,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    googleTerrain = L.tileLayer('http://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}', {
        maxZoom: 18,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    });

    osm_wms = L.tileLayer.wms('http://ows.mundialis.de/services/service?', {
        layers: 'OSM-WMS',
        maxZoom: 18
    });

    topmapa = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 18
    });

    toner = L.tileLayer('https://stamen-tiles-{s}.a.ssl.fastly.net/toner/{z}/{x}/{y}{r}.{ext}', {
        subdomains: 'abcd',
        ext: 'png',
        maxZoom: 18
    });

    memomaps = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18
    });
}

function configurarMenuPrincipal() {
    var divShape = document.getElementById("divShape");
    var divBuscaCoordenada = document.getElementById("divBuscaCoordenada");
    var divAdminCapas = document.getElementById("divAdminCapas");
    var divExtraData = document.getElementById("divExtraData");

    btnCerrar.onclick = function () {
        divPopupContainer.style.display = "none";
    }

    closeAyuda.onclick = function () {
        var divAyudaBusca = document.getElementById("divAyudaBusca");
        divAyudaBusca.style.display = "none";
        divAyudaBuscaFinal.style.display = "none";
        var ctlBuscas = document.getElementsByClassName("ctlBusca");
        var nCtlBuscas = ctlBuscas.length;
        var exito = false;
        for (var i = 0; i < nCtlBuscas; i++) {
            exito = ctlBuscas[i].classList.contains("tx-pivot");
            if (exito) {
                ctlBuscas[i].classList.toggle("tx-pivot");
                break;
            }
        }
    }

    const targetNode = document.getElementById('divPrueba');
    var icon_close_gral = document.getElementById("icon-close-gral");
    icon_close_gral.onclick = function () {
        targetNode.style.display = "none";
    }
    //nota: escucha de cambio estado de atributos
    const config = { attributes: true, attributeFilter: ['style'] };
    const callback = (mutationsList) => {
        for (let mutation of mutationsList) {
            if (mutation.type === 'attributes') {
                let estado = targetNode.style.display;
                if (estado == "none") {
                    ulMenuDatos.style.display = "none";
                    divShape.style.display = "none";
                    divBuscaCoordenada.style.display = "none";
                    divAdminCapas.style.display = "none";
                    divExtraData.style.display = "none";

                    opcionMenu = "";
                    if (targetNode.classList.contains("fondo")) {
                        targetNode.classList.remove("fondo");
                    }
                }
            }
        }
    }
    const observer = new MutationObserver(callback);
    observer.observe(targetNode, config);

    lblLegend002.onclick = function () {
        opcionMenu = "datos Login";
        divFooterGrupo.classList.toggle("toggle__legend");
        if (divFooterGrupo.classList.contains("toggle__legend")) {
            divLegendContent.style.marginTop = "98vh";
        } else {
            divLegendContent.style.marginTop = "79vh";
        }
    }

}

function llamadaMenusDatos(menu, titulo) {
    var ulMenuDatos = document.getElementById(menu);
    var lblEstilosMapas = document.getElementById(titulo);
    divPrueba.style.display = "inline";
    ulMenuDatos.style.display = "inline";
    var tituloCab = document.getElementById("titulo-cab");
    tituloCab.innerText = lblEstilosMapas.innerText;
}

a1FldSingle.onclick = function () {
    divKeyPlane.style.display = "none";
    divThemeComp.style.display = "none";
    divFldSingle.style.display = "inline";
    spnfldSingle.innerHTML = a1FldSingle.innerText;
    spnfldSingle.style.fontWeight = "bold";
    files = [];
    fupArchivos.value = "";
    lstArchivos.innerHTML = "";
}

a2KeyPlane.onclick = function () {
    divFldSingle.style.display = "none";
    divThemeComp.style.display = "none";
    divKeyPlane.style.display = "inline-block";
    spnkeyPlane.innerHTML = a2KeyPlane.innerText;
    spnkeyPlane.style.fontWeight = "bold";
    files = [];
    fupKeyPlane.value = "";
    lstKeyPlane.innerHTML = "";
}

a3ThemeComp.onclick = function () {
    divFldSingle.style.display = "none";
    divKeyPlane.style.display = "none";
    divThemeComp.style.display = "inline-block";
    spnThemeComp.innerHTML = a3ThemeComp.innerText;
    spnThemeComp.style.fontWeight = "bold";
    files = [];
    fupThemeComp.value = "";
    lsThemeComp.innerHTML = "";
}

function mostrarRptaFotoGrandePteBas(rpta) {
    contCodFotosPteBas++;
    listaFotosPteBas.push(rpta);
    if (contCodFotosPteBas == 1) mostrarPreviewFoto(0);
    if (contCodFotosPteBas < listaCodFotosPteBas.length) {
        Http.get("Mapa/getFotoGrandePuenteBasico?idFoto=" + listaCodFotosPteBas[contCodFotosPteBas], mostrarRptaFotoGrandePteBas, "blob");
    }
}

function configurarEventosPagina() {
    var paginas = document.getElementsByClassName("Pagina");
    var nPaginas = paginas.length;
    for (var j = 0; j < nPaginas; j++) {
        paginas[j].onclick = function () {
            var indicePagina = +this.getAttribute("data-pag");
            mostrarPreviewFoto(indicePagina);
        }
    }
}

function mostrarPreviewFoto(indicePagina) {
    var rpta = listaFotosPteBas[indicePagina];
    if (rpta.size > 0) {
        var blob = new Blob([rpta], { "type": "image/jpg" });
        imgPreview.src = URL.createObjectURL(blob);
    } else {
        imgPreview.src = '';
    }
}

fupArchivos.onchange = function () {
    files = [];
    files = fupArchivos.files;
    var nFiles = files.length;
    var html = "";
    for (var i = 0; i < nFiles; i++) {
        html += "<option>";
        html += files[i].name;
        html += "</option>";
    }
    lstArchivos.innerHTML = html;    
}

fupKeyPlane.onchange = function () {
    files = [];
    files = fupKeyPlane.files;
    var nFiles = files.length;
    var html = "";
    for (var i = 0; i < nFiles; i++) {
        html += "<option>";
        html += files[i].name;
        html += "</option>";
    }
    lstKeyPlane.innerHTML = html;
}

fupThemeComp.onchange = function () {
    files = [];
    files = fupThemeComp.files;
    var nFiles = files.length;
    var html = "";
    for (var i = 0; i < nFiles; i++) {
        html += "<option>";
        html += files[i].name;
        html += "</option>";
    }
    lsThemeComp.innerHTML = html;
}

function iniciarVariablesViajesFilesGis() {
    viajesContador = 0;
    viajesTotal = 0;
    filesContador = 0;
    filesTotal = files.length;
}

function iniciarFileGis() {
    fileSize = files[filesContador].size;
    viajesContador = 0;
    viajesTotal = Math.floor(fileSize / viajesPaquete);
    if (fileSize % viajesPaquete > 0) viajesTotal++;
    viajesArchivo = files[filesContador].name;
}

function enviarFilesGis(carpeta) {
    var inicio = viajesContador * viajesPaquete;
    var fin = inicio + viajesPaquete;
    var file = files[filesContador];
    var blob = file.slice(inicio, fin);
    var flag = (filesContador == 0 && viajesContador == 0 ? "1" : "0");
    var url = "Mapa/SubirArchivo?nombreArchivo=" + viajesArchivo + "&viajeActual=" + (viajesContador + 1) + "&flgInicio=" + flag + "&carpeta=" + carpeta;
    Http.post(url, mostrarRptSubirArchivo, blob);
}

function mostrarRptSubirArchivo(rpta) {
    if (rpta) {
        viajesContador++;
        if (viajesContador < viajesTotal) {
            enviarFilesGis(rpta);
        } else {
            filesContador++;
            if (filesContador < filesTotal) {
                iniciarFileGis();
                enviarFilesGis(rpta);
            } else {
                getServiceGis(rpta);
            }
        }
    }
}

btnProcesar.onclick = function () {
    var nFiles = files.length;
    var txtCapa = document.getElementById("txtCapa");
    var txtPFIS = document.getElementById("txtPFIS");

    if (nFiles == 0) {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe seleccionar un archivo como minimo...", "Error02", false);
    } else if (txtCapa.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar un nombre de Capa de Area Afectada ...", "Error03", false);
    } else if (txtPFIS.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar un Codigo PFIS ...", "Error04", false);
    } else {
        divContainerMensaje.style.display = "inline";
        iniciarVariablesViajesFilesGis();
        iniciarFileGis();
        enviarFilesGis("");
    }
}

function getServiceGis(carpeta) {
    var capa = document.getElementById("txtCapa").value;
    var pfis = document.getElementById("txtPFIS").value;
    var tipoGeo = document.getElementById("cboTipoGeo").value;
    var sisRef = document.getElementById("cboSisRef").value;
    var urlGeoProcesor = "https://sig.pvn.gob.pe/arcgis_server/rest/services/DV/GEOSERV_TRANSF_CAD_GIS_MASIVO/GPServer/TRANSFORMA_CAD_TO_GIS_MASIVO";
    var params = { "nombre_carpeta": carpeta, "nombre_capa": capa, "tipo_geometria": tipoGeo, "codigo_pfis": pfis, "sistema_referencia": sisRef };

    geoPro.submitJob(urlGeoProcesor, params).then((jobInfo) => {
        const newoptions = {
            interval: 1500,
            statusCallback: (j) => {}
        };
        jobInfo.waitForJobCompletion(newoptions).then((j) => {
            if (j.messages[0].type == "informative" && j.messages[5].description.split("|")[0] != "exito" ) {
                Alerta.Mensaje(divAlerta, "Mensaje", j.messages[5].description, "Error05", false);
                divContainerMensaje.style.display = "none";
                Http.get("Mapa/eliminarCarpeta?carpeta=" + carpeta, function (rpta) {
                    console.log("Resultado de eliminar cuando falla: " + rpta);
                });
            } else {
                Alerta.Mensaje(divAlerta, "Mensaje", "GeoProceso finalizado...", "Error06", false);
                var cidjob = j.messages[5].description.split("|")[1];
                Http.get("Mapa/bajarArchivoZip?carpeta=" + carpeta + "&idjob=" + cidjob, function (rpta) {
                    divContainerMensaje.style.display = "none";
                    if (rpta.size > 0) {
                        var blob = new Blob([rpta], { "type": "application/zip" });
                        var link = document.createElement("a")
                        link.download = carpeta + ".zip";
                        link.href = URL.createObjectURL(blob);
                        link.click();

                        var txtCapa = document.getElementById("txtCapa");
                        var txtPFIS = document.getElementById("txtPFIS");
                        var lstArchivos = document.getElementById("lstArchivos");
                        files = [];
                        lstArchivos.innerHTML = "";
                        txtCapa.value = "";
                        txtPFIS.value = "";
                        Http.get("Mapa/eliminarCarpeta?carpeta=" + carpeta, function (rpta) {
                            console.log("Resultado de eliminar cuando finaliza: " + rpta);
                        });
                    }
                }, "blob");
            }
        }).catch(function (j) {
            Alerta.Mensaje(divAlerta, "Mensaje", j.messages[0].description, "Error07", false);
            divContainerMensaje.style.display = "none";
        });
    }).catch(function (j) {
        Alerta.Mensaje(divAlerta, "Mensaje", j.messages[0].description, "Error08", false);
        divContainerMensaje.style.display = "none";
    });
}

btnProKeyPlane.onclick = function () {
    var nFiles = files.length;
    var txtCapa = document.getElementById("txtCapaKeyPlane");
    var txtCapaKeyPlane2 = document.getElementById("txtCapaKeyPlane2");
    var txtPFIS = document.getElementById("txtPFISKeyPlane");
    var txtDisKeyPlane = document.getElementById("txtDisKeyPlane");

    if (nFiles == 0) {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe seleccionar un archivo como minimo...", "Error09", false);
    } else if (txtCapa.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar un nombre de Capa de Area Afectada...", "Error10", false);
    } else if (txtCapaKeyPlane2.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar un Nombre de Capa - Codigo Afectacion...", "Error11", false);
    } else if (txtPFIS.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar un Codigo PFIS...", "Error12", false);
    } else if (txtDisKeyPlane.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar una Distancia de Area - codigo Afectacion...", "Error13", false);
    } else {
        divContainerMensaje.style.display = "inline";
        iniciarVariablesViajesFilesGis();
        iniciarFileGis();
        enviarFilesGisPlanoClave("");
    }
}

function enviarFilesGisPlanoClave(carpeta) {
    var inicio = viajesContador * viajesPaquete;
    var fin = inicio + viajesPaquete;
    var file = files[filesContador];
    var blob = file.slice(inicio, fin);
    var flag = (filesContador == 0 && viajesContador == 0 ? "1" : "0");
    var url = "Mapa/SubirArchivo?nombreArchivo=" + viajesArchivo + "&viajeActual=" + (viajesContador + 1) + "&flgInicio=" + flag + "&carpeta=" + carpeta;
    Http.post(url, mostrarRptSubirArchivoPlanoClave, blob);
}

function mostrarRptSubirArchivoPlanoClave(rpta) {
    if (rpta) {
        viajesContador++;
        if (viajesContador < viajesTotal) {
            enviarFilesGisPlanoClave(rpta);
        } else {
            filesContador++;
            if (filesContador < filesTotal) {
                iniciarFileGis();
                enviarFilesGisPlanoClave(rpta);
            } else {
                getServiceGisPlanoClave(rpta);
            }
        }
    }
}

function getServiceGisPlanoClave(carpeta) {
    var capa = document.getElementById("txtCapaKeyPlane").value;
    var tipoGeo = document.getElementById("cboTipoGeo2").value;
    var capaLabel = document.getElementById("txtCapaKeyPlane2").value;
    var pfis = document.getElementById("txtPFISKeyPlane").value;
    var distancia = document.getElementById("txtDisKeyPlane").value;
    var sisRef = document.getElementById("cboSisRef2").value;
    var urlGeoProcesor = "https://sig.pvn.gob.pe/arcgis_server/rest/services/DV/GEOSERV_TRANSF_CAD_GIS_PLANOCLAVE/GPServer/TRANSFORMA_CAD_TO_GIS_PLANO_CLAVE";
    var params = { "nombre_carpeta": carpeta, "nombre_capa_area": capa, "tipo_geometria": tipoGeo, "nombre_capa_label": capaLabel, "codigo_pfis": pfis, "distancia_label": distancia, "sistema_referencia": sisRef };

    geoPro.submitJob(urlGeoProcesor, params).then((jobInfo) => {
        const newoptions = {
            interval: 1500,
            statusCallback: (j) => { }
        };
        jobInfo.waitForJobCompletion(newoptions).then((j) => {
            if (j.messages[0].type == "informative" && j.messages[5].description.split("|")[0] != "exito") {
                Alerta.Mensaje(divAlerta, "Mensaje", j.messages[5].description, "Error14", false);
                divContainerMensaje.style.display = "none";
                Http.get("Mapa/eliminarCarpeta?carpeta=" + carpeta, function (rpta) {
                    console.log("Resultado de eliminar cuando falla: " + rpta);
                });
            } else {
                Alerta.Mensaje(divAlerta, "Mensaje", "GeoProceso finalizado...", "Error15", false);
                var cidjob = j.messages[5].description.split("|")[1];
                Http.get("Mapa/bajarArchivoZip?carpeta=" + carpeta + "&idjob=" + cidjob, function (rpta) {
                    divContainerMensaje.style.display = "none";
                    if (rpta.size > 0) {
                        var blob = new Blob([rpta], { "type": "application/zip" });
                        var link = document.createElement("a")
                        link.download = carpeta + ".zip";
                        link.href = URL.createObjectURL(blob);
                        link.click();

                        var txtCapa = document.getElementById("txtCapa");
                        var txtPFIS = document.getElementById("txtPFIS");
                        var lstArchivos = document.getElementById("lstArchivos");
                        files = [];
                        lstArchivos.innerHTML = "";
                        txtCapa.value = "";
                        txtPFIS.value = "";
                        Http.get("Mapa/eliminarCarpeta?carpeta=" + carpeta, function (rpta) {
                            console.log("Resultado de eliminar cuando finaliza: " + rpta);
                        });
                    }
                }, "blob");
            }
        }).catch(function (j) {
            Alerta.Mensaje(divAlerta, "Mensaje", j.messages[0].description, "Error16", false);
            divContainerMensaje.style.display = "none";
        });
    }).catch(function (j) {
        Alerta.Mensaje(divAlerta, "Mensaje", j.messages[0].description, "Error17", false);
        divContainerMensaje.style.display = "none";
    });
}

btnProThemeComp.onclick = function () {
    var nFiles = files.length;
    var txtCapaMaThemeComp = document.getElementById("txtCapaMaThemeComp");
    var txtLabMaThemeComp = document.getElementById("txtLabMaThemeComp");
    var txtEjeThemeComp = document.getElementById("txtEjeThemeComp");
    var txtDerViThemeComp = document.getElementById("txtDerViThemeComp");
    var txtEstacaThemeComp = document.getElementById("txtEstacaThemeComp");
    var txtProgThemeComp = document.getElementById("txtProgThemeComp");
    var txtDisThemeComp = document.getElementById("txtDisThemeComp");
    var txtPFISThemeComp = document.getElementById("txtPFISThemeComp");

    if (nFiles == 0) {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe seleccionar un archivo como minimo...", "Error18", false);
    } else if (txtCapaMaThemeComp.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar " + lab1.innerText, "Error19", false);
    } else if (txtLabMaThemeComp.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar " + lab2.innerText, "Error20", false);
    } else if (txtEjeThemeComp.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar " + lab3.innerText, "Error21", false);
    } else if (txtDerViThemeComp.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar " + lab4.innerText, "Error22", false);
    } else if (txtEstacaThemeComp.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar " + lab5.innerText, "Error23", false);
    } else if (txtProgThemeComp.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar " + lab6.innerText, "Error24", false);
    } else if (txtDisThemeComp.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar " + lab7.innerText, "Error25", false);
    } else if (txtPFISThemeComp.value.trim() == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar " + lab8.innerText, "Error26", false);
    } else {
        divContainerMensaje.style.display = "inline";
        iniciarVariablesViajesFilesGis();
        iniciarFileGis();
        enviarFilesGisThemeComponente("");
    }
}

function enviarFilesGisThemeComponente(carpeta) {
    var inicio = viajesContador * viajesPaquete;
    var fin = inicio + viajesPaquete;
    var file = files[filesContador];
    var blob = file.slice(inicio, fin);
    var flag = (filesContador == 0 && viajesContador == 0 ? "1" : "0");
    var url = "Mapa/SubirArchivo?nombreArchivo=" + viajesArchivo + "&viajeActual=" + (viajesContador + 1) + "&flgInicio=" + flag + "&carpeta=" + carpeta;
    Http.post(url, mostrarRptSubirArchivoThemeComponen, blob);
}

function mostrarRptSubirArchivoThemeComponen(rpta) {
    if (rpta) {
        viajesContador++;
        if (viajesContador < viajesTotal) {
            enviarFilesGisThemeComponente(rpta);
        } else {
            filesContador++;
            if (filesContador < filesTotal) {
                iniciarFileGis();
                enviarFilesGisThemeComponente(rpta);
            } else {
                getServiceGisThemaComponente(rpta);
            }
        }
    }
}

function getServiceGisThemaComponente(carpeta) {
    var capaMatriz = document.getElementById("txtCapaMaThemeComp").value;
    var capaLabel = document.getElementById("txtLabMaThemeComp").value;
    var capaEje = document.getElementById("txtEjeThemeComp").value;
    var capaDerecho = document.getElementById("txtDerViThemeComp").value;
    var capaEstaca = document.getElementById("txtEstacaThemeComp").value;
    var capaProg = document.getElementById("txtProgThemeComp").value;
    var distancia = document.getElementById("txtDisThemeComp").value;
    var pfis = document.getElementById("txtPFISThemeComp").value;
    var sisRef = document.getElementById("cboSisRef3").value;

    var urlGeoProcesor = "https://sig.pvn.gob.pe/arcgis_server/rest/services/DV/GEOSERV_TRANSF_CAD_GIS_COMPLEMENTARIOS/GPServer/TRANSFORMA_CAD_TO_GIS_COMPLEMENTARIOS";
    var params = { "nombre_carpeta": carpeta, "capa_matriz": capaMatriz, "capa_label_matriz": capaLabel, "capa_eje_via": capaEje, "capa_derecho_via": capaDerecho, "capa_estacas": capaEstaca, "capa_label_progresivas": capaProg, "distancia_label_progresivas": distancia, "codigo_pfis": pfis, "sistema_referencia": sisRef};

    geoPro.submitJob(urlGeoProcesor, params).then((jobInfo) => {
        const newoptions = {
            interval: 1500,
            statusCallback: (j) => { }
        };
        jobInfo.waitForJobCompletion(newoptions).then((j) => {
            if (j.messages[0].type == "informative" && j.messages[5].description.split("|")[0] != "exito") {
                Alerta.Mensaje(divAlerta, "Mensaje", j.messages[5].description, "Error27", false);
                divContainerMensaje.style.display = "none";
                Http.get("Mapa/eliminarCarpeta?carpeta=" + carpeta, function (rpta) {
                    console.log("Resultado de eliminar cuando falla: " + rpta);
                });
            } else {
                Alerta.Mensaje(divAlerta, "Mensaje", "GeoProceso finalizado...", "Error28", false);
                var cidjob = j.messages[5].description.split("|")[1];
                Http.get("Mapa/bajarArchivoZip?carpeta=" + carpeta + "&idjob=" + cidjob, function (rpta) {
                    divContainerMensaje.style.display = "none";
                    if (rpta.size > 0) {
                        var blob = new Blob([rpta], { "type": "application/zip" });
                        var link = document.createElement("a")
                        link.download = carpeta + ".zip";
                        link.href = URL.createObjectURL(blob);
                        link.click();

                        var txtCapa = document.getElementById("txtCapa");
                        var txtPFIS = document.getElementById("txtPFIS");
                        var lstArchivos = document.getElementById("lstArchivos");
                        files = [];
                        lstArchivos.innerHTML = "";
                        txtCapa.value = "";
                        txtPFIS.value = "";
                        Http.get("Mapa/eliminarCarpeta?carpeta=" + carpeta, function (rpta) {
                            console.log("Resultado de eliminar cuando finaliza: " + rpta);
                        });
                    }
                }, "blob");
            }
        }).catch(function (j) {
            Alerta.Mensaje(divAlerta, "Mensaje", j.messages[0].description, "Error29", false);
            divContainerMensaje.style.display = "none";
        });
    }).catch(function (j) {
        Alerta.Mensaje(divAlerta, "Mensaje", j.messages[0].description, "Error30", false);
        divContainerMensaje.style.display = "none";
    });
}

btnGradMinSeg.onclick = function () {
    if (txtLatGrados.value == "" || txtLatMinutos.value == "" || txtLatSegundos.value == "" || txtLngGrados.value == "" || txtLngMinutos.value == "" || txtLngSegundos.value == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar los valores solicitados...", "Error31", false);
    } else {
        var latGrad = +txtLatGrados.value;
        var latMin = +txtLatMinutos.value;
        var latseg = +txtLatSegundos.value;
        var lngGrad = +txtLngGrados.value;
        var lngMin = +txtLngMinutos.value;
        var lngSeg = +txtLngSegundos.value;

        if (!Validacion.ValidarIntervalo(latGrad, 90, -90)) {
            Alerta.Mensaje(divAlerta, "Mensaje", "Grados de latitud no validos...", "Error32", false);
            return;
        }
        if (!Validacion.ValidarIntervalo(latMin, 60, 0)) {
            Alerta.Mensaje(divAlerta, "Mensaje", "Minutos de latitud no validos...", "Error33", false);
            return;
        }
        if (!Validacion.ValidarIntervalo(latseg, 60, 0)) {
            Alerta.Mensaje(divAlerta, "Mensaje", "Segundos de latitud no validos...", "Error34", false);
            return;
        }
        if (!Validacion.ValidarIntervalo(lngGrad, 180, -180)) {
            Alerta.Mensaje(divAlerta, "Mensaje", "Grados de longitud no validos...", "Error35", false);
            return;
        }
        if (!Validacion.ValidarIntervalo(lngMin, 60, 0)) {
            Alerta.Mensaje(divAlerta, "Mensaje", "Minutos de longitud no validos...", "Error36", false);
            return;
        }
        if (!Validacion.ValidarIntervalo(lngSeg, 60, 0)) {
            Alerta.Mensaje(divAlerta, "Mensaje", "Segundos de longitud no validos...", "Error37", false);
            return;
        }
        var latString = txtLatGrados.value + " " + txtLatMinutos.value + " " + txtLatSegundos.value + (rbnLatSur.checked ? "S" : "N");
        var lonString = txtLngGrados.value + " " + txtLngMinutos.value + " " + txtLngSegundos.value + (rbnLngOeste.checked ? "E" : "W");
        var lat = parseDMS(latString).toFixed(5);
        var lng = parseDMS(lonString).toFixed(5);
        marcadorDeMapa(lat, lng);
    }
}

function parseDMS(dmsStr) {
    if (typeof dmsStr === 'number' && isFinite(dmsStr)) return Number(dmsStr);
    var dms = String(dmsStr).trim().replace(/^-/, '').replace(/[NSEW]$/i, '').split(/[^0-9.,]+/);
    if (dms[dms.length - 1] == '') dms.splice(dms.length - 1);
    if (dms == '') return NaN;
    switch (dms.length) {
        case 3:
            var deg = dms[0] / 1 + dms[1] / 60 + dms[2] / 3600;
            break;
        case 2:
            var deg = dms[0] / 1 + dms[1] / 60;
            break;
        case 1:
            var deg = dms[0];
            break;
        default:
            return NaN;
    }
    if (/^-|[WS]$/i.test(dmsStr.trim())) deg = -deg;
    return Number(deg);
}

btnUTM.onclick = function () {
    var easting = parseFloat(document.getElementById("txtUtmEste").value);
    var northing = parseFloat(document.getElementById("txtUtmNorte").value);
    var zone = parseInt(document.getElementById("cboUtmZona").value);
    var southern = true;

    if (easting == "" || northing == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar los valores...", "Error38", false);
    } else {
        if (!Validacion.ValidarIntervalo(+easting, 833979, 166021)) {
            Alerta.Mensaje(divAlerta, "Mensaje", "Dato UTM Este no validos...", "Error39", false);
            return;
        }
        if (!Validacion.ValidarIntervalo(+northing, 10000000, 0)) {
            Alerta.Mensaje(divAlerta, "Mensaje", "Dato UTM Norte no validos...", "Error40", false);
            return;
        }
        var latlon = utmToLatLng(easting, northing, zone, southern);
        marcadorDeMapa(latlon.lat, latlon.lng);
    }
}

function utmToLatLng(x, y, utmz, southern) {
    var a = 6378137.0;
    var f = 1 / 298.2572236;
    var b = a * (1 - f);
    var e = Math.sqrt(1 - Math.pow(b, 2) / Math.pow(a, 2));
    var e0 = e / Math.sqrt(1 - Math.pow(e, 1));

    var esq = (1 - (b / a) * (b / a));
    var e0sq = e * e / (1 - Math.pow(e, 2));
    var zcm = 3 + 6 * (utmz - 1) - 180;
    var e1 = (1 - Math.sqrt(1 - Math.pow(e, 2))) / (1 + Math.sqrt(1 - Math.pow(e, 2)));
    var M0 = 0;
    var M = 0;
    var k = 1;
    var k0 = 0.9996;
    var drad = Math.PI / 180;

    if (!southern)
        M = M0 + y / k0;
    else
        M = M0 + (y - 10000000) / k;

    var mu = M / (a * (1 - esq * (1 / 4 + esq * (3 / 64 + 5 * esq / 256))));
    var phi1 = mu + e1 * (3 / 2 - 27 * e1 * e1 / 32) * Math.sin(2 * mu) + e1 * e1 * (21 / 16 - 55 * e1 * e1 / 32) * Math.sin(4 * mu);
    phi1 = phi1 + e1 * e1 * e1 * (Math.sin(6 * mu) * 151 / 96 + e1 * Math.sin(8 * mu) * 1097 / 512);
    var C1 = e0sq * Math.pow(Math.cos(phi1), 2);
    var T1 = Math.pow(Math.tan(phi1), 2);
    var N1 = a / Math.sqrt(1 - Math.pow(e * Math.sin(phi1), 2));
    var R1 = N1 * (1 - Math.pow(e, 2)) / (1 - Math.pow(e * Math.sin(phi1), 2));
    var D = (x - 500000) / (N1 * k0);
    var phi = (D * D) * (1 / 2 - D * D * (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * e0sq) / 24);
    phi = phi + Math.pow(D, 6) * (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * e0sq - 3 * C1 * C1) / 720;
    phi = phi1 - (N1 * Math.tan(phi1) / R1) * phi;

    var lat = Math.floor(1000000 * phi / drad) / 1000000;
    var lng = D * (1 + D * D * ((-1 - 2 * T1 - C1) / 6 + D * D * (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * e0sq + 24 * T1 * T1) / 120)) / Math.cos(phi1);
    lng = lngd = zcm + lng / drad;

    return { lat: lat.toFixed(5), lng: lng.toFixed(5) };
}

btnCerrarVideo.onclick = function () {
    ifrVideo.src = "";
    divPopupContainerVideo.style.display = "none";
}

cboVideo.onchange = function () {
    if (this.value == "") {
        ifrVideo.src = "https://www.youtube.com/embed/live_stream?channel=UCoeVMqkjrxKfI9oGtBTUW_A";
    } else {
        ifrVideo.src = "https://www.youtube.com/embed/" + this.value;
    }
}

function FunOpen(obj) {
    var elemento = obj.nextElementSibling.style.display;
    var jello = document.getElementsByClassName("ocultar12");
    var nReg = jello.length;
    for (var i = 0; i < nReg; i++) {
        jello[i].style.display = "none";
    }
    var dato;
    if (elemento == "inline") dato = "none";
    else dato = "inline";
    var elemento2 = obj.nextElementSibling;
    elemento2.style.display = dato;
    divShortCut.style.display = "none";
    divConBusqueda.style.display = "none";
}

function funCambiaColor(obj) {
    var idGrupo = obj.getAttribute("data-idGrupo");
    coloresGrupo[idGrupo] = obj.value;
    var layerGrupo = grupos[idGrupo];

    layerGrupo.eachLayer(function (layer) {
        layer.setStyle({
            color: obj.value
        });
    });
    var elemento = obj.parentNode.parentNode.parentNode;
    elemento.style.display = "none";

    var svgXml = document.getElementById("svgLeg" + idGrupo);
    var color = obj.value;
    if (svgXml != null) {
        svgXml.style.fill = color;
    }
}

function funQuitarCapa(id) {
    var chkTree = document.getElementById(id);
    if (chkTree != null) {
        chkTree.click();
    }
}

function funBuscaDatoCapa(obj, idGrupo) {
    var elemento = obj.parentNode.parentNode.parentNode;
    var lstChecks = treeCapas.ObtenerListaChecks();
    var nombreCapa = lstChecks[idGrupo].nombre;
    elemento.style.display = "none";
    divConBusqueda.style.display = "inline";
    var listaFiltros = Array.from(filtroBusqueda[idGrupo]);
    var listaValores = Array.from(valorBusqueda[idGrupo]);
    var listaControles = Array.from(controlesBusqueda[idGrupo]);
    var nListaFiltros = listaFiltros.length;
    var listaFiltrosNew = [];
    var listaValoresNew = [];
    var listaControlesNew = [];
    var claves = Object.keys(ordenCampos);
    var nClaves = claves.length;
    var clave;
    var pos = -1;
    if (nClaves > 0) {
        for (var j = 0; j < nClaves; j++) {
            clave = claves[j];
            if (idGrupo == clave) {
                var nroOrden = ordenCampos[idGrupo].length;
                for (var k = 0; k < nroOrden; k++) {
                    pos = listaFiltros.indexOf(ordenCampos[idGrupo][k]);
                    if (pos > -1) {
                        listaFiltrosNew.push(ordenCampos[idGrupo][k]);
                        listaValoresNew.push(listaValores[pos]);
                        listaControlesNew.push(listaControles[pos]);
                    }
                }
                listaFiltros = [];
                listaValores = [];
                listaControles = [];
                filtroBusqueda[idGrupo] = [];
                valorBusqueda[idGrupo] = [];
                controlesBusqueda[idGrupo] = [];
                listaFiltros = Array.from(listaFiltrosNew);
                listaValores = Array.from(listaValoresNew);
                listaControles = Array.from(listaControlesNew);
                filtroBusqueda[idGrupo] = Array.from(listaFiltros);
                valorBusqueda[idGrupo] = Array.from(listaValores);
                controlesBusqueda[idGrupo] = Array.from(listaControles);
                break;
            }
        }
    }
    var html = "";
    html += "<label style='font-weight:bold'>";
    html += nombreCapa;
    html += "</label>";
    if (nListaFiltros > 0) {
        html += "<table style='font-size:0.8rem;font-weight:600'>";
        html += "<tr>";
        html += "<th style='width:100px;font-weight:bold'>Campos:</th>";
        html += "<th style='width:200px;font-weight:bold'>Valores:</th>";
        html += "</tr>";
        for (var i = 0; i < nListaFiltros; i++) {
            var listaControlesN = listaControles[i].split("|");
            var nroControl = listaControlesN.length;
            html += "<tr>";
            html += "<td>";
            html += listaFiltros[i];
            html += "</td>";
            html += "<td>";
            if (listaControlesN[0] == "T") {
                html += "<input type='text' class='ctlBusca el-button2 ";
                if (nroControl == 3 && listaControlesN[2] != "") html += listaControlesN[2];
                html += "' width='180' maxlength='";
                html += listaControlesN[1];
                html += "' value='";
                html += listaValores[i];
                html += "' />";
            } else if (listaControlesN[0] == "D") {
                html += "<input type='date' class='ctlBusca el-button2' width='180' value='";
                html += listaValores[i];
                html += "' />";
            } else if (listaControlesN[0] == "C") {
                html += "<select id='cbo";
                html += listaFiltros[i].substr(0, listaFiltros[i].length -1);
                html += "' class='ctlBusca el-button3' style = 'width:180px' ></select > ";
            } else if (listaControlesN[0] == "P") {
                html += "<div style='display:flex;justify-content:start'>";
                html += "<select class='ctlBusca el-button3 tx-help' style='width:150px' data-titulo></select>";
                html += "<button class='el-button3' onclick='buscarDatoMapa(this)' data-titulo='";
                html += nombreCapa;
                html += "'><i class='icon-more-popup'></i></button>";
                html += "</div>";
            }
            html += "</td>";
            html += "</tr>";
            if (listaFiltros[i].startsWith("Departamento")) {
                listaDpto = Array.from(listaValores[i]);
            }
            if (listaFiltros[i].startsWith("Provincia")) {
                listaProv = Array.from(listaValores[i]);
            }
            if (listaFiltros[i].startsWith("Distrito")) {
                listaDist = Array.from(listaValores[i]);
            }
        }
        html += "</table>";
    }
    divConBusquedaSpace.innerHTML = html;
    Validacion.ValidarNumerosEnLinea("N");
    divConBusquedaSpace.setAttribute("data-idGrupo", idGrupo);
    var ctlBuscas = document.getElementsByClassName("ctlBusca");
    var nCtlBuscas = ctlBuscas.length;
    var listaValoresCombos = comboBusqueda[idGrupo];
    var titulosAyuda, seleccion, c = 0;
    for (var i = 0; i < nCtlBuscas; i++) {
        seleccion = ctlBuscas[i];
        titulosAyuda = listaFiltros[i];
        if (seleccion.tagName == "SELECT") {
            var exito = seleccion.classList.contains("tx-help");
            if (!exito) {
                GUI.Combo(seleccion, listaValores[i], "seleccione");
                seleccion.value = listaValoresCombos[c];
                c++;
            } else {
                seleccion.setAttribute("data-titulo", titulosAyuda);
                GUI.Combo(seleccion, [], "seleccione");
                lsDatosGrillaPopup[titulosAyuda] = listaValores[i];
            }
        }
    }
    iniciarCombosUbigeo();
}

function buscarDatoMapa(obj) {
    var tituloAyuda = document.getElementById("tituloAyuda");
    var nombreTitAyuda = document.getElementById("nombreTitAyuda");
    var divAyudaBusca = document.getElementById("divAyudaBusca");
    divAyudaBusca.style.display = "inline-block";
    divAyudaBuscaFinal.style.display = "inline-block";
    var seleccion = obj.previousSibling;
    var tituloObjeto = obj.getAttribute("data-titulo");
    var titulo = seleccion.getAttribute("data-titulo");
    tituloAyuda.innerHTML = titulo;
    nombreTitAyuda.innerHTML = tituloObjeto;
    seleccion.classList.toggle("tx-pivot");

    var claves = Object.keys(lsDatosGrillaPopup);
    var nClave = claves.length;
    var lsGrilla = [];
    for (var j = 0; j < nClave; j++) {
        if (titulo == claves[j]) {
            lsGrilla = lsDatosGrillaPopup[titulo];
            break;
        }
    }
    GUI.Grilla(divGrillaBusca, lsGrilla, "rvn", null, "Total de registros:", null, null, null, null, 15, 10, true, false, false, false, false, false, false, true, false, false, false, true);
}

function anchoOption(seleccion) {
    var selectedText = seleccion.options[seleccion.selectedIndex].text;
    seleccion.style.width = "180px";
}

function seleccionarFila(id, idRegistro, fila) {
    var divAyudaBusca = document.getElementById("divAyudaBusca");
    var primeraDerecha = fila.querySelector('.Derecha').textContent;
    var primeraIzquierda = fila.querySelector('.Izquierda').textContent;
    var lstBuscaDatoCapa = [];
    lstBuscaDatoCapa.push(primeraDerecha + "|" + primeraIzquierda);

    var cboBuscaDatoCapa = document.getElementsByClassName("tx-pivot")[0];
    GUI.Combo(cboBuscaDatoCapa, lstBuscaDatoCapa, "seleccione");
    cboBuscaDatoCapa.options.selectedIndex = 1;
    cboBuscaDatoCapa.title = primeraIzquierda;
    cboBuscaDatoCapa.classList.toggle("tx-pivot");
    divAyudaBusca.style.display = "none";
    divAyudaBuscaFinal.style.display = "none";
}

btnBuscar.onclick = function () {
    var idGrupo = divConBusquedaSpace.getAttribute("data-idGrupo");
    var ctlBuscas = document.getElementsByClassName("ctlBusca");
    var nCtlBuscas = ctlBuscas.length;
    var listaEtiquetas = filtroBusqueda[idGrupo];
    var listaValores = valorBusqueda[idGrupo];
    var listaValoresCombos = comboBusqueda[idGrupo];
    var c = 0;
    var nroBusqueda = 0;
    var data = idGrupo + "~";
    for (var i = 0; i < nCtlBuscas; i++) {
        var valor = ctlBuscas[i].value.trim();
        if (ctlBuscas[i].id == "cboDepartamento") {
            data += listaEtiquetas[i];
            data += "|";
            if (valor == "") {
                if (i < nCtlBuscas - 1) data += "~";
            } else {
                data += valor;
                nroBusqueda++;
            }
        }
        else if (ctlBuscas[i].id == "cboProvincia") {
            data += listaEtiquetas[i];
            data += "|";
            if (valor == "") {
                if (i < nCtlBuscas - 1) data += "~";
            } else {
                data += valor.substr(2, 2);
                nroBusqueda++;
            }
        }
        else if (ctlBuscas[i].id == "cboDistrito") {
            data += listaEtiquetas[i];
            data += "|";
            if (valor == "") {
                if (i < nCtlBuscas - 1) data += "~";
            } else {
                data += valor.substr(4, 2);
                nroBusqueda++;
            }
        }
        else {
            if (valor != "") {
                if (ctlBuscas[i].tagName == "INPUT") {
                    listaValores[i] = valor;
                    nroBusqueda++;
                    if (ctlBuscas[i].type == "date") {
                        var valida_ctlBusca = ValidaFecha.Validacion(valor, 2000, 2040);
                        if (valida_ctlBusca != true) {
                            ctlBuscas[i].style.boxShadow = "0px 0px 2px 1.5px #Bc061b, 1px 1px 1px rgba(0,0,0,0.35)";
                            Alerta.Mensaje(divAlerta, "Mensaje", "El campo 'Fecha Toma Datos' tiene formato incorrecto", "ErrorValidandoFechas" + i, false);
                            return;
                        }
                    }
                } else if (ctlBuscas[i].tagName == "SELECT") {
                    listaValoresCombos[c] = valor;
                    nroBusqueda++;
                    c++;
                }
                data += listaEtiquetas[i];
                data += "|";
                data += valor;
            }
        }
        if (i < nCtlBuscas - 1) {
            if (valor != "") data += "~";
        }
    }
    if (nroBusqueda > 0) {
        valorBusqueda[idGrupo] = listaValores;
        comboBusqueda[idGrupo] = listaValoresCombos;
        divConBusqueda.style.display = "none";
        var frm = new FormData();
        frm.append("Data", data);
        divContainerMensaje.style.display = "inline";
        Http.post("Mapa/buscarCapasAvanzada", mostrarRptaBuscarCapasAvanzada, frm, "text");
    } else {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe almenos ingresar una condiciones de busqueda...", "Error41", false);
    }
}

btnCerrarBuscar.onclick = function () {
    divConBusqueda.style.display = "none";
}

btnDeleteGrupoCapa.onclick = function () {
    var idGrupo = divConBusquedaSpace.getAttribute("data-idGrupo");
    var ctlBuscas = document.getElementsByClassName("ctlBusca");
    var nCtlBuscas = ctlBuscas.length;
    for (var i = 0; i < nCtlBuscas; i++) {
        ctlBuscas[i].value = "";
    }
    var divEncontrado = document.getElementById("divBloque" + idGrupo);
    divEncontrado.style.backgroundColor = "white";
    divEncontrado.setAttribute("data-color", "white");

    var layerGrupo = grupos[idGrupo];
    layerGrupo.eachLayer(function (layer) {
        layer.setStyle({
            weight: 0.75
        });
    });
}

function mostrarRptaBuscarCapasAvanzada(rpta) {
    if (rpta) {
        var data = rpta.split("~");
        var idGrupo = data[0];
        var idCapas = data[1].split("|");
        var layerGrupo = grupos[idGrupo];
        var divEncontrado = document.getElementById("divBloque" + idGrupo);
        var exito = false;
        divEncontrado.style.backgroundColor = "yellow";
        divEncontrado.setAttribute("data-color", "yellow");

        var coordenBusquedaGlobal = [];
        layerGrupo.eachLayer(function (layer) {
            try {
                var featureCapa = layer.toGeoJSON().features[0];
                var idCapa = featureCapa.p.id;
                var coordenBusqueda = [];
                if (idCapas.indexOf(idCapa) > -1) {
                    exito = true;
                    var coordenadas = featureCapa.geometry.coordinates;
                    if (coordenadas.length == 1) {
                        coordenBusqueda = [coordenadas[0][0][1], coordenadas[0][0][0]];
                        //mapa.setView(coordenBusqueda, 18);
                        coordenBusquedaGlobal.push(coordenBusqueda);
                        layer.setStyle({
                            weight: 7
                        });
                    }else if (coordenadas.length == 2) {
                        if (Array.isArray(coordenadas[0])) {
                            if (coordenadas[0][1] == undefined) {
                                if (Array.isArray(coordenadas[0][0])) {
                                    coordenBusqueda = [coordenadas[0][0][0][1], coordenadas[0][0][0][0]];
                                }
                            } else {
                                coordenBusqueda = [coordenadas[0][1], coordenadas[0][0]];
                            }
                            
                        } else {
                            coordenBusqueda = [coordenadas[1], coordenadas[0]];
                        }
                        //coordenBusqueda = [coordenadas[1], coordenadas[0]];
                        //mapa.setView(coordenBusqueda, 18);
                        coordenBusquedaGlobal.push(coordenBusqueda);
                        layer.setStyle({
                            weight: 7
                        });
                    } else {
                        //NOTA: find others types geometries
                        coordenadas.forEach(function (c) {
                            var nLineas = c.length;
                            if (nLineas == 2) {
                                if (!Array.isArray(c[1]) && !Array.isArray(c[0])) {
                                    coordenBusqueda = [c[1], c[0]];
                                }
                            } else if (nLineas > 2) {
                                for (var j = 0; j < nLineas; j++) {
                                    var nCampos = c[j].length;
                                    if (nCampos == 2 && !Array.isArray(c[j][1]) && !Array.isArray(c[j][0])) {
                                        if (Array.isArray(c[0])) {
                                            coordenBusqueda = [c[0][1], c[0][0]];
                                        } else {
                                            coordenBusqueda = [c[1], c[0]];
                                        }
                                    }
                                }
                            }
                            coordenBusquedaGlobal.push(coordenBusqueda);
                        });
                        if (coordenBusqueda.length > 0) {
                            //mapa.setView(coordenBusqueda, 18);
                            layer.setStyle({
                                weight: 7
                            });
                        }
                    }
                }
            } catch (error) {
                console.log(error);
            }
        });

        var btnCerrar = document.getElementById("icon-close-gral");
        if(btnCerrar != null) btnCerrar.click();
        if (coordenBusquedaGlobal.length > 0) {
            mapa.fitBounds(coordenBusquedaGlobal);
        }

        //var myBounds = new L.LatLngBounds(myPoints);
        //var centro = polygon.getBounds().getCenter();
        //mapa.setView(coordenBusquedaGlobal, 18);

        if (!exito) {
            Alerta.Mensaje(divAlerta, "Mensaje", "NO se encontraron coincidencias...", "Error42", false);
        }
    } else {
        Alerta.Mensaje(divAlerta, "Mensaje", "NO se encontraron coincidencias...", "Error42", false);
    }
    divContainerMensaje.style.display = "none";
}

function crearBotonesCapas(lstChecks) {
    var nCapaGrupo = ordenGrupo.length;
    var htmlBotones = "";
    var clave = "";
    var color = "";
    listaGrupos = [];

    for (var i = 0; i < nCapaGrupo; i++) {
        clave = ordenGrupo[i];
        color = coloresGrupo[clave];
        if (color == undefined) color = "#000000";
          
        if (clave in lstChecks) {
            if ("srv" in lstChecks[clave] && "tipo" in lstChecks[clave]) {
                if (lstChecks[clave].srv == "0" && lstChecks[clave].tipo != "") {
                    listaGrupos.push(clave + "|" + lstChecks[clave].nombre);
                    htmlBotones += "<div class='list-group-item drag' data-color='' data-id='";
                    htmlBotones += clave;
                    htmlBotones += "' id='divBloque";
                    htmlBotones += clave;
                    htmlBotones += "'>";
                    htmlBotones += "<div class='btn-group'>";
                    htmlBotones += "<label class='";
                    htmlBotones += "icon-";
                    if ("tipo" in lstChecks[clave]) {
                        switch (lstChecks[clave].tipo) {
                            case "1":
                                htmlBotones += "point";
                                break;
                            case "2":
                                htmlBotones += "line";
                                break;
                            case "3":
                                htmlBotones += "polygon";
                                break;
                        }
                    }
                    htmlBotones += "'>&nbsp;&nbsp;</label>";
                    htmlBotones += "<label>";
                    htmlBotones += lstChecks[clave].nombre;
                    htmlBotones += "</label>";
                    htmlBotones += "</div>";
                    htmlBotones += "<div class='btn-group'>";
                    htmlBotones += "<button class='MyButton' onclick='FunShortCutPerCapa(\"";
                    htmlBotones += clave;
                    htmlBotones += "\",\"";
                    htmlBotones += lstChecks[clave].nombre;
                    htmlBotones += "\",\"";
                    htmlBotones += lstChecks[clave].tipo;
                    htmlBotones += "\");'>";
                    htmlBotones += "<i class='eyeClose'></i>";
                    htmlBotones += "</button>";
                    htmlBotones += "<button class='MyButton' onclick='FunOpen(this)'><i class='icon-more'></i>";
                    htmlBotones += "</button>";
                    htmlBotones += "<ul class='dropdown-menu2 jello ocultar12' style='display:none'>";
                    htmlBotones += "<li>";
                    htmlBotones += "<label class='dropdown-item2'><i class='icon-change'></i>&nbsp;&nbsp;Cambiar Color&nbsp;&nbsp;";
                    htmlBotones += "<input type='color' onchange='funCambiaColor(this)' value='";
                    htmlBotones += color;
                    htmlBotones += "' data-idGrupo='";
                    htmlBotones += clave;
                    htmlBotones += "'></label>";
                    htmlBotones += "</li>";
                    //htmlBotones += "<li class='divider'></li>";
                    htmlBotones += "<li>";
                    htmlBotones += "<label class='dropdown-item2'><i class='icon-zoom'></i>&nbsp;&nbsp;";
                    htmlBotones += "<span onclick='funBuscaDatoCapa(this,\"";
                    htmlBotones += clave;
                    htmlBotones += "\");'>Busqueda...</span>&nbsp;";
                    htmlBotones += "</label>";
                    htmlBotones += "</li>";
                    //htmlBotones += "<li class='divider'></li>";
                    htmlBotones += "<li>";
                    htmlBotones += "<label onclick='funQuitarCapa(";
                    htmlBotones += clave;
                    htmlBotones += ")' class='dropdown-item2'><i class='icon-logout'></i>&nbsp;&nbsp;Quitar Capa&nbsp;</label>";
                    htmlBotones += "</li>";
                    htmlBotones += "</ul>";
                    htmlBotones += "</div>";
                    htmlBotones += "</div>";
                }
            }
        }
    }
    divGrupoGesCapas.innerHTML = htmlBotones;
    configurarArrastreGrupos();
    GUI.Combo(cboEscogeCapaDown, listaGrupos);
    cboEscogeCapaDown.selectedIndex = 0;
}

componentAddLayer.onclick = function () {
    divPopupContainerGesCapas.style.display = "inline";
    var listaGrupoCapas = treeCapas.ObtenerListaGrupoCapas();
    var claves = Object.keys(listaGrupoCapas);
    var nClaves = claves.length;
    var htmlBotones = "";
    var htmlTabs = "";
    var idPrimerGrupo = "";

    for (var i = 0; i < nClaves; i++) {
        var clave = claves[i];
        if (i == 0) idPrimerGrupo = clave;
        htmlBotones += "<button class='btnTab el-button' id='btnTab";
        htmlBotones += clave;
        htmlBotones += "' data-id='";
        htmlBotones += clave;
        htmlBotones += "'>";
        htmlBotones += listaGrupoCapas[clave];
        htmlBotones += "</button>";
        htmlTabs += "<div style='display:none' class='divTab' id='tab";
        htmlTabs += clave;
        htmlTabs += "'>";
        htmlTabs += "<div id='divGrupo";
        htmlTabs += clave;
        htmlTabs += "' style='width:650px;height:520px;overflow-y:scroll' >";
        var capasGrupo = window["Grupo_" + clave];
        var clavesCapasGrupo = Object.keys(capasGrupo);
        var nClavesCapasGrupo = clavesCapasGrupo.length;
        htmlTabs += "<table style='width:90%'>";
        htmlTabs += "<tr style='font-size:14px'>";
        htmlTabs += "<td style='width:10%;font-weight:bold'>Ver</td>";
        htmlTabs += "<td style='width:10%;font-weight:bold'>Tipo</td>";
        htmlTabs += "<td style='width:70%;font-weight:bold'>Descripcion</td>";
        htmlTabs += "</tr>";
        for (var j = 0; j < nClavesCapasGrupo; j++) {
            var claveCapaGrupo = clavesCapasGrupo[j];
            htmlTabs += "<tr>";
            htmlTabs += "<td>";
            htmlTabs += "<input type='checkbox' class='chkTab' data-id='";
            htmlTabs += claveCapaGrupo;
            htmlTabs += "' data-tipo='";
            htmlTabs += capasGrupo[claveCapaGrupo].tipo;
            htmlTabs += "'>";
            htmlTabs += "</td>";
            htmlTabs += "<td>";
            htmlTabs += "<label class='";
            htmlTabs += "icon-";
            switch (capasGrupo[claveCapaGrupo].tipo) {
                case "1":
                    htmlTabs += "point";
                    break;
                case "2":
                    htmlTabs += "line";
                    break;
                case "3":
                    htmlTabs += "polygon";
                    break;
            }
            htmlTabs += "'>&nbsp;&nbsp;</label>";
            htmlTabs += "</td>";
            htmlTabs += "<td>";
            htmlTabs += "<span>";
            htmlTabs += capasGrupo[claveCapaGrupo].nombre;
            htmlTabs += "</span>";
            htmlTabs += "</td>";
            htmlTabs += "</tr>";
        }
        htmlTabs += "</table>";
        htmlTabs += "</div>";
        htmlTabs += "</div>";
    }
    divBotonesGesCapas.innerHTML = htmlBotones;
    divTabsGesCapas.innerHTML = htmlTabs;

    var btnTabs = document.getElementsByClassName("btnTab");
    var nBtnTabs = btnTabs.length;
    for (var i = 0; i < nBtnTabs; i++) {
        btnTabs[i].onclick = function () {
            // NOTA: Ocultar todos los tabs
            var divTabs = document.getElementsByClassName("divTab");
            var nDivTabs = divTabs.length;
            for (var j = 0; j < nDivTabs; j++) {
                divTabs[j].style.display = "none";
            }
            //NOTA: Mostrar solo el tab de acuerdo al boton seleccionado
            var tabSel = document.getElementById("tab" + this.getAttribute("data-id"));
            tabSel.style.display = "inline";
        }
    }

    var primerBtnTab = document.getElementById("btnTab" + idPrimerGrupo);
    if (primerBtnTab != null) {
        primerBtnTab.click();
    }

    // NOTA: muestra los checks marcados...
    var chkTabs = document.getElementsByClassName("chkTab");
    var nChkTabs = chkTabs.length;
    var idCapa;
    var listChecks = treeCapas.ObtenerListaChecks();
    for (var i = 0; i < nChkTabs; i++) {
        for (var j = 0; j < nChkTabs; j++) {
            idCapa = chkTabs[j].getAttribute("data-id");
            chkTabs[j].checked = (idCapa in listChecks);
        }
    }

    // NOTA: programar los eventos clicks de los checks ...
    for (var i = 0; i < nChkTabs; i++) {
        chkTabs[i].onclick = function () {
            var chkTree = document.getElementById(this.getAttribute("data-id"));
            if (chkTree != null) {
                chkTree.click();
            }
        }
    }
    var btnTab1 = document.getElementById("btnTab1");
    if (btnTab1 != null) btnTab1.click();
}

btnCerrarGesCapas.onclick = function () {
    divPopupContainerGesCapas.style.display = "none";
}

function configurarArrastreGrupos() {
    var btns = document.getElementsByClassName("list-group-item drag");
    var nBtns = btns.length;
    for (var i = 0; i < nBtns; i++) {
        var btn = btns[i];
        btn.draggable = true;
        btn.ondragstart = function (e) {
            e.dataTransfer.setData("idOrigen", e.target.id);
            e.dataTransfer.effectAllowed = "move";
        }
        btn.ondragover = function (e) {
            e.preventDefault();
        }
        btn.ondrop = function (e) {
            e.preventDefault();
            if (e.target.id) {
                var idOrigen = e.dataTransfer.getData("idOrigen");
                var divOrigen = document.getElementById(idOrigen);
                if (divOrigen != null) {
                    var idDestino = e.target.id;
                    var idGrupoOrigen = idOrigen.substr(9, idOrigen.length);
                    var idGrupoDestino = idDestino.substr(9, idDestino.length);
                    var posOrigen = ordenGrupo.indexOf(idGrupoOrigen);
                    var posDestino = ordenGrupo.indexOf(idGrupoDestino);
                    var delta = posOrigen - posDestino;
                    var campo = ordenGrupo[posOrigen];
                    if (delta < 0) {
                        for (var j = posOrigen; j < posDestino; j++) {
                            ordenGrupo[j] = ordenGrupo[j + 1];
                        }
                    } else {
                        for (var j = posOrigen; j > posDestino; j--) {
                            ordenGrupo[j] = ordenGrupo[j - 1];
                        }
                    }
                    ordenGrupo[posDestino] = campo;
                    var lstChecks = treeCapas.ObtenerListaChecks();
                    crearBotonesCapas(lstChecks);
                    ordenarCapas();
                    configurarArrastreGrupos();
                }
            }
        }
    }
}

function ordenarCapas(delta) {
    var botonesCapa = divGrupoGesCapas.childNodes;
    var nBotonesCapa = botonesCapa.length;

    for (var i = 0; i < nBotonesCapa; i++) {
        var botonCapa = botonesCapa[i];
        var idGrupo = botonCapa.getAttribute("data-id");
        var layerGrupo = grupos[idGrupo];

        layerGrupo.eachLayer(function (layer) {
            if (delta > 0) layer.bringToFront();
            else layer.bringToBack();
        });
    }
}

function FunShortCutPerCapa(id, nombre, tipo) {
    var obj = { "nombre": nombre, "tipo": tipo };
    capaShortCut[id] = obj;
    divShortCut.style.display = "none";
    funQuitarCapa(id);
    mostrarCapaShortCut();
}

function mostrarCapaShortCut() {
    var claves = Object.keys(capaShortCut);
    var nClaves = claves.length;
    var html = "";
    if (nClaves > 0) {
        html += "<table style='width:90%'>";
        html += "<tr style='font-size:12px'>";
        html += "<td style='width:10%;font-weight:bold'>Ver</td>";
        html += "<td style='width:10%;font-weight:bold'>Tipo</td>";
        html += "<td style='width:70%;font-weight:bold'>Descripcion</td>";
        html += "</tr>";
        for (var j = 0; j < nClaves; j++) {
            var clave = claves[j];
            html += "<tr>";
            html += "<td>";
            html += "<input type='checkbox' class='chkSC' data-id='";
            html += clave;
            html += "' data-tipo='";
            html += capaShortCut[clave].tipo;
            html += "'>";
            html += "</td>";
            html += "<td>";
            html += "<label class='";
            html += "icon-";
            switch (capaShortCut[clave].tipo) {
                case "1":
                    html += "point";
                    break;
                case "2":
                    html += "line";
                    break;
                case "3":
                    html += "polygon";
                    break;
            }
            html += "'>&nbsp;&nbsp;</label>";
            html += "</td>";
            html += "<td>";
            html += "<label>";
            html += capaShortCut[clave].nombre;
            html += "</label>";
            html += "</td>";
            html += "</tr>";
        }
        html += "</table>";
    }
    divContentShtCut.innerHTML = html;

    var chkSCs = document.getElementsByClassName("chkSC");
    var nChkSCs = chkSCs.length;

    for (var i = 0; i < nChkSCs; i++) {
        chkSCs[i].onclick = function () {
            var id = this.getAttribute("data-id");
            var chkTree = document.getElementById(id);
            if (chkTree != null) {
                delete capaShortCut[id];
                mostrarCapaShortCut();
                chkTree.click();
                divShortCut.style.display = "none";
            }
        }
    }
}

bntShortcut.onclick = function () {
    var claves = Object.keys(capaShortCut);
    var nClaves = claves.length;
    if (nClaves > 0) {
        var dato = divShortCut.style.display;
        var valor;
        if (dato == "inline") valor = "none";
        else valor = "inline";
        divShortCut.style.display = valor;
        divConBusqueda.style.display = "none";
    }
}

btnLimpiarCapa.onclick = function () {
    capaShortCut = {};
    mostrarCapaShortCut();
    divShortCut.style.display = "none";
}

a1Geometria.onclick = function () {
    divA1Geometria.style.display = "inline";
    divA2Grados.style.display = "none";
    divA3Utms.style.display = "none";
}

a2Grados.onclick = function () {
    divA1Geometria.style.display = "none";
    divA2Grados.style.display = "inline-block";
    divA3Utms.style.display = "none";
}

a3Utms.onclick = function () {
    divA1Geometria.style.display = "none";
    divA2Grados.style.display = "none";
    divA3Utms.style.display = "inline";
}

btnGradGreom.onclick = function () {
    var latitud = txtLatGeom.value;
    var longitud = txtLngGeom.value;

    var validoLat = Validacion.ValidarIntervalo(+latitud, 90, -90);
    var validoLng = Validacion.ValidarIntervalo(+longitud, 180, -180);

    if (latitud == "" || longitud == "") {
        Alerta.Mensaje(divAlerta, "Mensaje", "Debe ingresar un valor a buscar...", "Error43", false);
    } else if (!validoLat){
        Alerta.Mensaje(divAlerta, "Mensaje", "valor de latitud no valido...", "Error44", false);
    } else if (!validoLng){
        Alerta.Mensaje(divAlerta, "Mensaje", "valor de longitud no valido...", "Error45", false);
    } else {
        marcadorDeMapa(latitud, longitud);
    }
}

btnGradDele.onclick = btnGradMinSegDele.onclick = btnUTMDele.onclick = function () {
    var nReg = grupoMarkers.length;
    txtLatGeom.value = "";
    txtLngGeom.value = "";
    for (var i = 0; i < nReg; i++) {
        mapa.removeLayer(grupoMarkers[i]);
    }
}

function marcadorDeMapa(latitud, longitud) {
    var svgURL = "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjMDAwMDAwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNnB4IiBoZWlnaHQ9IjE2cHgiIHZpZXdCb3g9IjAgMCA0MTkuNzY4IDQxOS43NjgiPg0KPGc+DQoJPGc+DQoJCTxwYXRoIGQ9Ik0yMDkuODg1LDE3Ni41NTljLTE4LjM3OCwwLTMzLjMyNCwxNC45NDUtMzMuMzI0LDMzLjMyNGMwLDE4LjM3MSwxNC45NDYsMzMuMzIyLDMzLjMyNCwzMy4zMjINCgkJCWMxOC4zNzEsMCwzMy4zMjQtMTQuOTUxLDMzLjMyNC0zMy4zMjJDMjQzLjIwOSwxOTEuNTA0LDIyOC4yNTYsMTc2LjU1OSwyMDkuODg1LDE3Ni41NTl6IE0yMDkuODg1LDIyNi41NDYNCgkJCWMtOS4xOTMsMC0xNi42NjQtNy40NzgtMTYuNjY0LTE2LjY2M2MwLTkuMTkzLDcuNDcxLTE2LjY2LDE2LjY2NC0xNi42NmM5LjE4NywwLDE2LjY2LDcuNDY3LDE2LjY2LDE2LjY2DQoJCQlDMjI2LjU0NSwyMTkuMDY4LDIxOS4wNzEsMjI2LjU0NiwyMDkuODg1LDIyNi41NDZ6Ii8+DQoJCTxwYXRoIGQ9Ik00MTEuNDM4LDIwMS41NTFoLTk5Ljk5NmMtNC4wMzQtNDkuNTYyLTQzLjY2My04OS4xODktOTMuMjI1LTkzLjIyNVY4LjMyOWMwLTQuNTk3LTMuNzM2LTguMzI5LTguMzMyLTguMzI5DQoJCQljLTQuNjA1LDAtOC4zMzIsMy43MzItOC4zMzIsOC4zMjl2OTkuOTk3Yy00OS41NjgsNC4wMzUtODkuMTg5LDQzLjY2My05My4yMjcsOTMuMjI1SDguMzMyYy00LjU5OCwwLTguMzMyLDMuNzM1LTguMzMyLDguMzMyDQoJCQljMCw0LjYwNSwzLjczNCw4LjMzMiw4LjMzMiw4LjMzMmg5OS45OTRjNC4wMzcsNDkuNTY4LDQzLjY2NSw4OS4xODgsOTMuMjI3LDkzLjIyNXY5OS45OTZjMCw0LjU5OSwzLjczNiw4LjMzMiw4LjMzMiw4LjMzMg0KCQkJYzQuNjA0LDAsOC4zMzItMy43MzMsOC4zMzItOC4zMzJWMzExLjQzMmM0OS41NjItNC4wMjYsODkuMTg5LTQzLjY1NCw5My4yMjUtOTMuMjE3aDk5Ljk5NmM0LjU5OSwwLDguMzMtMy43MzYsOC4zMy04LjMzMg0KCQkJQzQxOS43NjgsMjA1LjI4LDQxNi4wMzUsMjAxLjU1MSw0MTEuNDM4LDIwMS41NTF6IE0yMDkuODg1LDI5NS4xNDZjLTQ3LjAxOCwwLTg1LjI2NC0zOC4yNTctODUuMjY0LTg1LjI2NA0KCQkJYzAtNDcuMDE3LDM4LjI0Ni04NS4yNjEsODUuMjY0LTg1LjI2MWM0Ny4wMDgsMCw4NS4yNjEsMzguMjQ0LDg1LjI2MSw4NS4yNjFDMjk1LjE0NiwyNTYuODksMjU2Ljg5MywyOTUuMTQ2LDIwOS44ODUsMjk1LjE0NnoiLz4NCgk8L2c+DQo8L2c+DQo8L3N2Zz4NCg==";
    var iconoBlinkYellow = new L.icon({
        iconUrl: svgURL,
        iconSize: [40, 40],
        shadowSize: [10, 10]
    });
    mapa.setView([latitud, longitud], 15);
    var marker = L.marker([latitud, longitud], {
        icon: iconoBlinkYellow
    });
    marker.addTo(mapa);
    grupoMarkers.push(marker);
    var latlng = "lat: " + latitud + ", lng: " + longitud;
    spnCoordenadas.innerHTML = latlng;
    spnCoordenadas.style.fontWeight = "bold";
}

function fun_conFoco(e) {
    mapa.dragging.disable();
    e.cancelBubble = true;
}

function fun_sinFoco(e) {
    mapa.dragging.enable();
    e.cancelBubble = false;
}

function controlBotonesMenu() {
    var valores = ctlBonto.split("~");
    if (ctlLayerTree != null) ctlLayerTree.remove(mapa);
    if (ctlSearchCoord != null) ctlSearchCoord.remove(mapa);
    if (ctlCadToGis != null) ctlCadToGis.remove(mapa);
    if (ctlStreamVideo != null) ctlStreamVideo.remove(mapa);
    if (ctlGestorLayers != null) ctlGestorLayers.remove(mapa);
    if (ctlExtraerData != null) ctlExtraerData.remove(mapa);


    if (valores[0].split("|")[0] != "") {
        L.Control.LayerTree = L.Control.extend({
            options: {
                position: 'topleft'
            },
            onAdd: function () {
                var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                var button = L.DomUtil.create('a', 'leaflet-control-button', container);
                button.innerHTML = "<i class='icon-layer-menu' aria-hidden='true'></i>";
                L.DomEvent.disableClickPropagation(button);
                L.DomEvent.on(button, 'click', function () {
                    divPrueba.classList.add("fondo");
                    opcionMenu = "ConfMenu";
                    llamadaMenusDatos("ulMenuDatos", "lblEstilosMapas");
                });
                container.title = valores[0].split("|")[0];
                container.style.width = "22px";
                container.style.height = "22px";
                container.style.backgroundPosition = "50% 50%";
                container.style.backgroundRepeat = "no-repeat";
                container.style.display = "block";
                container.style.padding = "0px";
                container.style.borderRadius = "4px";
                container.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
                container.style.cursor = "auto";
                container.style.textAlign = "center";
                container.style.backgroundColor = "#ffffff";
                return container;
            },
            onRemove: function () { },
        });
        ctlLayerTree = new L.Control.LayerTree();
        ctlLayerTree.addTo(mapa);
    }    

    if (valores[1].split("|")[0] != "") {
        L.Control.SearchCoords = L.Control.extend({
            options: {
                position: 'topleft'
            },
            onAdd: function () {
                var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                var button = L.DomUtil.create('a', 'leaflet-control-button', container);
                button.innerHTML = "<i class='icon-coordenada-menu' aria-hidden='true'></i>";
                L.DomEvent.disableClickPropagation(button);
                L.DomEvent.on(button, 'click', function () {
                    opcionMenu = "SearchCoord";
                    llamadaMenusDatos("divBuscaCoordenada", "lblbuscaCoorde");
                });
                container.title = valores[1].split("|")[0];
                container.style.width = "22px";
                container.style.height = "22px";
                container.style.backgroundPosition = "50% 50%";
                container.style.backgroundRepeat = "no-repeat";
                container.style.display = "block";
                container.style.padding = "0px";
                container.style.borderRadius = "4px";
                container.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
                container.style.cursor = "auto";
                container.style.textAlign = "center";
                container.style.backgroundColor = "#ffffff";
                return container;
            },
            onRemove: function () { },
        });
        ctlSearchCoord = new L.Control.SearchCoords();
        ctlSearchCoord.addTo(mapa);
    }

    if (valores[2].split("|")[0] != "") {
        L.Control.CadToGis = L.Control.extend({
            options: {
                position: 'topleft'
            },
            onAdd: function () {
                var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                var button = L.DomUtil.create('a', 'leaflet-control-button', container);
                button.innerHTML = "<i class='icon-cad-menu' aria-hidden='true'></i>";
                L.DomEvent.disableClickPropagation(button);
                L.DomEvent.on(button, 'click', function () {
                    opcionMenu = "ConfigShape";
                    llamadaMenusDatos("divShape", "lblconversionCADGis");
                });
                container.title = valores[2].split("|")[0];
                container.style.width = "22px";
                container.style.height = "22px";
                container.style.backgroundPosition = "50% 50%";
                container.style.backgroundRepeat = "no-repeat";
                container.style.display = "block";
                container.style.padding = "0px";
                container.style.borderRadius = "4px";
                container.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
                container.style.cursor = "auto";
                container.style.textAlign = "center";
                container.style.backgroundColor = "#ffffff";
                return container;
            },
            onRemove: function () { },
        });
        ctlCadToGis = new L.Control.CadToGis();
        ctlCadToGis.addTo(mapa);
    }

    if (valores[3].split("|")[0] != "") {
        L.Control.StreamVideo = L.Control.extend({
            options: {
                position: 'topleft'
            },
            onAdd: function () {
                var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                var button = L.DomUtil.create('a', 'leaflet-control-button', container);
                button.innerHTML = "<i class='icon-streamVideo-menu' aria-hidden='true'></i>";
                L.DomEvent.disableClickPropagation(button);
                L.DomEvent.on(button, 'click', function () {
                    divPopupContainerVideo.style.display = "inline";
                    Http.get("Mapa/listarVideoStreaming", function (rpta) {
                        if (rpta) {
                            var listaVideo = rpta.split("~");
                            GUI.Combo(cboVideo, listaVideo, valores[3]);
                            cboVideo.onchange();
                        }
                    });
                });
                container.title = valores[3].split("|")[0];
                container.style.width = "22px";
                container.style.height = "22px";
                container.style.backgroundPosition = "50% 50%";
                container.style.backgroundRepeat = "no-repeat";
                container.style.display = "block";
                container.style.padding = "0px";
                container.style.borderRadius = "4px";
                container.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
                container.style.cursor = "auto";
                container.style.textAlign = "center";
                container.style.backgroundColor = "#ffffff";
                return container;
            },
            onRemove: function () { },
        });
        ctlStreamVideo = new L.Control.StreamVideo();
        ctlStreamVideo.addTo(mapa);
    }

    if (valores[4].split("|")[0] != "") {
        L.Control.GestorLayers = L.Control.extend({
            options: {
                position: 'topleft'
            },
            onAdd: function () {
                var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                var button = L.DomUtil.create('a', 'leaflet-control-button', container);
                button.innerHTML = "<i class='icon-gestionCapas-menu' aria-hidden='true'></i>";
                L.DomEvent.disableClickPropagation(button);
                L.DomEvent.on(button, 'click', function () {
                    opcionMenu = "GestionCapa";
                    llamadaMenusDatos("divAdminCapas", "lblAdminCapas");
                });
                container.title = valores[4].split("|")[0];
                container.style.width = "22px";
                container.style.height = "22px";
                container.style.backgroundPosition = "50% 50%";
                container.style.backgroundRepeat = "no-repeat";
                container.style.display = "block";
                container.style.padding = "0px";
                container.style.borderRadius = "4px";
                container.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
                container.style.cursor = "auto";
                container.style.textAlign = "center";
                container.style.backgroundColor = "#ffffff";
                return container;
            },
            onRemove: function () { },
        });
        ctlGestorLayers = new L.Control.GestorLayers();
        ctlGestorLayers.addTo(mapa);
    }

    if (valores[5].split("|")[0] != "") {
        L.Control.ExtraerData = L.Control.extend({
            options: {
                position: 'topleft'
            },
            onAdd: function () {
                var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                var button = L.DomUtil.create('a', 'leaflet-control-button', container);
                button.innerHTML = "<i class='icon-shape-menu' aria-hidden='true'></i>";
                L.DomEvent.disableClickPropagation(button);
                L.DomEvent.on(button, 'click', function () {
                    opcionMenu = "Extraccion";
                    llamadaMenusDatos("divExtraData", "lblexportShape");
                });
                container.title = valores[5].split("|")[0];
                container.style.width = "22px";
                container.style.height = "22px";
                container.style.backgroundPosition = "50% 50%";
                container.style.backgroundRepeat = "no-repeat";
                container.style.display = "block";
                container.style.padding = "0px";
                container.style.borderRadius = "4px";
                container.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
                container.style.cursor = "auto";
                container.style.textAlign = "center";
                container.style.backgroundColor = "#ffffff";
                return container;
            },
            onRemove: function () { },
        });
        ctlExtraerData = new L.Control.ExtraerData();
        ctlExtraerData.addTo(mapa);
    }

    L.Control.textboxPACRI = L.Control.extend({
        options: {
            position: 'topleft'
        },
        onAdd: function () {
            var text = L.DomUtil.create('div', 'leaflet-control');
            var html = "";
            html = "<button><i class='icon-road-path' aria-hidden='true'></i></button>";
            html += "<input type='textbox' id='txtBuscaPACRI' style='height:25px;width:500px;border:1px solid #fff; display:none' onfocus='fun_conFoco(this)' onblur='fun_sinFoco(this)' placeholder='texto a buscar' />";
            html += "<div id='divBusqueda2' style='display:none'>";
            html += "<select id='lstBusqueda2' size='10' style='width:532px'></select>";
            html += "</div>";
            text.innerHTML = html;
            L.DomEvent.disableClickPropagation(text);
            L.DomEvent.on(text, 'click', function (e) {
                e.cancelBubble = true;
                if (e.target.nodeName == "I") {
                    var txtBuscaPACRI = document.getElementById("txtBuscaPACRI");
                    var divBusqueda2 = document.getElementById("divBusqueda2");
                    var estado = txtBuscaPACRI.style.display;
                    if (estado == "none") {
                        txtBuscaPACRI.style.display = "inline-block";
                        if (ctlTextbox != null) ctlTextbox.remove(mapa);
                        if (ctlButtonSearch == null) ctlButtonSearch.addTo(mapa);
                    } else {
                        var valorBuscar = (txtBuscaPACRI.value).replace(/^\s+/, '').replace(/\s+$/, '');
                        if (valorBuscar == "") {
                            divBusqueda2.style.display = "none";
                            txtBuscaPACRI.style.display = "none";
                        } else {
                            Http.get("Mapa/listarDatosPacri?id=" + valorBuscar, mostrarRptaListarBusqueda, "text");
                        }
                    }
                }
            });
            L.DomEvent.on(text, 'dblclick', function (e) {
                e.cancelBubble = true;
                if (e.target.nodeName == "OPTION") {
                    var lstBusqueda2 = document.getElementById("lstBusqueda2");
                    if (lstBusqueda2 != null) {
                        var opcion = lstBusqueda2.options[lstBusqueda2.selectedIndex];
                        var codigo2 = opcion.getAttribute("data-id");
                        var codigo = codigo2.split("|")[0];
                        Http.get("Mapa/listarDatosPacri?id=" + codigo, mostrarRptaListarBusqueda, "text");
                    }
                }
            });
            text.title = "Busqueda de informacion de PACRIS";
            text.style.backgroundPosition = "50% 50%";
            text.style.backgroundRepeat = "no-repeat";
            text.style.display = "block";
            text.style.padding = "0px";
            text.style.borderRadius = "4px";
            text.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
            text.style.cursor = "auto";
            text.style.textAlign = "center";
            text.style.backgroundColor = "#ffffff";
            return text;
        },
        onRemove: function () {
        }
    });

    if (ctlTextboxPACRI != null) ctlTextboxPACRI.remove(mapa);
    ctlTextboxPACRI = new L.Control.textboxPACRI();
    ctlTextboxPACRI.addTo(mapa);

    L.Control.ButtonDownloadManual = L.Control.extend({
        options: {
            position: 'topleft'
        },
        onAdd: function () {
            var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
            var button = L.DomUtil.create('a', 'leaflet-control-button', container);
            button.innerHTML = "<i class='icon-download' aria-hidden='true'></i>";
            L.DomEvent.disableClickPropagation(button);
            L.DomEvent.on(button, 'click', function () {
                Alerta.Mensaje(divAlerta, "Mensaje", "Realmente desea descargar el archivo ...?", "DescargaManualPDF");
            });
            container.title = "Descargar Manual de Usuario";
            container.style.width = "22px";
            container.style.height = "22px";
            container.style.backgroundPosition = "50% 50%";
            container.style.backgroundRepeat = "no-repeat";
            container.style.display = "block";
            container.style.padding = "0px";
            container.style.borderRadius = "4px";
            container.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
            container.style.cursor = "auto";
            container.style.textAlign = "center";
            container.style.backgroundColor = "#ffffff";
            return container;
        },
        onRemove: function () { },
    });

    if (ctlButtonDownloadMan != null) ctlButtonDownloadMan.remove(mapa);
    ctlButtonDownloadMan = new L.Control.ButtonDownloadManual();
    ctlButtonDownloadMan.addTo(mapa);

    L.Control.ButtonSearch = L.Control.extend({
        options: {
            position: 'topleft'
        },
        onAdd: function () {
            var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
            var button = L.DomUtil.create('a', 'leaflet-control-button', container);
            button.innerHTML = "<i class='icon-searchMenu' aria-hidden='true'></i>";
            L.DomEvent.disableClickPropagation(button);
            L.DomEvent.on(button, 'click', function (e) {
                e.cancelBubble = true;
                opcionMenu = "BuscarDatos";
                var txtBuscaPACRI = document.getElementById("txtBuscaPACRI");
                var divBusqueda2 = document.getElementById("divBusqueda2");
                txtBuscaPACRI.style.display = "none";
                divBusqueda2.style.display = "none";
                txtBuscaPACRI.value = "";
                llamarButtonSearch();
            });
            container.title = "Busqueda General de Información";
            container.style.width = "22px";
            container.style.height = "22px";
            container.style.backgroundPosition = "50% 50%";
            container.style.backgroundRepeat = "no-repeat";
            container.style.display = "block";
            container.style.padding = "0px";
            container.style.borderRadius = "4px";
            container.style.boxShadow = "0 1px 7px rgba(0, 0, 0, 0.65)";
            container.style.cursor = "auto";
            container.style.textAlign = "center";
            container.style.backgroundColor = "#ffffff";
            return container;
        },
        onRemove: function () {
        },
    });

    if (ctlButtonSearch != null) ctlButtonSearch.remove(mapa);
    ctlButtonSearch = new L.Control.ButtonSearch();
    ctlButtonSearch.addTo(mapa);
}

function llamarButtonSearch() {    
    ctlButtonSearch.remove(mapa);
    L.Control.textbox = L.Control.extend({
        options: {
            position: 'topleft'
        },
        onAdd: function () {
            var text = L.DomUtil.create('div', 'leaflet-control');
            var html = "";
            html = "<button id='btnBusqueda'><i class='icon-searchMenu16'></i></button>";
            html += "<input type='textbox' id='txtBusqueda' style='height:25px;width:500px;border:1px solid #fff;' onfocus='fun_conFoco(this)' onblur='fun_sinFoco(this)' placeholder='texto a buscar' />";
            html += "<div id='divBusqueda' style='display:none'>";
            html += "<select id='lstBusqueda' size='10' style='width:532px'></select>";
            html += "</div>";
            text.innerHTML = html;
            L.DomEvent.on(text, 'dblclick', function (e) {
                e.cancelBubble = true;
                if (e.target.nodeName == "OPTION") {
                    var lstBusqueda = document.getElementById("lstBusqueda");
                    if (lstBusqueda != null) {
                        var opcion = lstBusqueda.options[lstBusqueda.selectedIndex];
                        var codigo = opcion.getAttribute("data-id");
                        Http.get("Mapa/listarBusquedaCoordenadas?id=" + codigo, mostrarRptaListarBusquedaGlobal, "text");
                        ctlTextbox.remove(mapa);
                    }
                }
            });
            return text;
        },
        onRemove: function () {
            opcionMenu = "";
            ctlButtonSearch.addTo(mapa);
        }
    });
    ctlTextbox = new L.Control.textbox();
    ctlTextbox.addTo(mapa);

    var btnBusqueda = document.getElementById("btnBusqueda");
    var txtBusqueda = document.getElementById("txtBusqueda");
    btnBusqueda.onclick = function (e) {
        e.cancelBubble = true;
        var dato = txtBusqueda.value.trim();
        if (dato != "") {
            var frm = new FormData();
            frm.append("Data", dato);
            Http.post("Mapa/listarBusqueda", mostrarRptaListarBusqueda, frm, "text");            
        } else {
            ctlTextbox.remove(mapa);
        }
    }
}

function mostrarRptaListarBusquedaCoordenadas(rpta) {
    if (rpta) {
        if (layerGrupoBusqueda != null) layerGrupoBusqueda.remove(mapa);
        rpta = rpta + "^";
        var gruposLista = rpta.split("^");
        var nroGruposLista = gruposLista.length-1;
        var svgHito = "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iaXNvLTg4NTktMSI/Pg0KPHN2ZyBoZWlnaHQ9IjE2cHgiIHdpZHRoPSIxNnB4IiB2ZXJzaW9uPSIxLjEiIGlkPSJMYXllcl8xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiANCgkgdmlld0JveD0iMCAwIDUxMiA1MTIiIHhtbDpzcGFjZT0icHJlc2VydmUiPg0KPHBvbHlnb24gc3R5bGU9ImZpbGw6IzM3OEI0RjsiIHBvaW50cz0iMjU2Ljk1OCwxMzguMTQgMTc4LjQ2OCw5Mi44MjMgMTU4Ljg0NSwxMDQuMTUyIDE3OC40NjgsMTM4LjE0IDI1Ni45NTgsMTgzLjQ1NSAiLz4NCjxwb2x5Z29uIHN0eWxlPSJmaWxsOiNDNkM1Q0I7IiBwb2ludHM9IjIzMS43MzQsNDUwLjkzNiAyNTYuOTU5LDQzNi4zNzIgMjgyLjE4Myw0NTEuMDE1IDI4Mi4xODMsNDk3LjQzNiAyNTYuOTU5LDUxMiANCgkyMzEuNzM0LDQ5Ny40MzYgIi8+DQo8cG9seWdvbiBzdHlsZT0iZmlsbDojQUNBQkIxOyIgcG9pbnRzPSIyMzEuNzM0LDQ1MC45MzYgMjMxLjczNCw0OTcuNDM2IDI1Ni45NTksNTEyIDI1Ni45NTksNDY1LjUgIi8+DQo8Zz4NCgk8cG9seWdvbiBzdHlsZT0iZmlsbDojODk4ODkwOyIgcG9pbnRzPSIyNTYuOTU5LDQ2NS41IDI4Mi4xODMsNDUxLjAxNSAyODIuMTgzLDQ5Ny40MzYgMjU2Ljk1OSw1MTIgCSIvPg0KCTxwYXRoIHN0eWxlPSJmaWxsOiM4OTg4OTA7IiBkPSJNMjYyLjQ3NSwxNi4wNjJ2LTAuMDA1aC0wLjAwMWMtMC4wMDItMC44MTUtMC41MzctMS42MzEtMS42MDYtMi4yNTINCgkJYy0yLjE0NS0xLjI0Ni01LjY2LTEuMjQ4LTcuODExLTAuMDA2Yy0xLjA3NSwwLjYyMS0xLjYxMywxLjQzOS0xLjYxNCwyLjI1N2wwLDB2NDM1LjEwN2wwLDBjLTAuMDAxLDAuODE4LDAuNTM2LDEuNjM1LDEuNjA5LDIuMjU1DQoJCWMyLjE0OCwxLjI0LDUuNjYyLDEuMjQyLDcuODExLDAuMDA2YzEuMDc3LTAuNjIxLDEuNjE0LTEuNDQxLDEuNjEyLTIuMjYxbDAsMFYxNi4wNjYNCgkJQzI2Mi40NzUsMTYuMDY1LDI2Mi40NzUsMTYuMDYzLDI2Mi40NzUsMTYuMDYyeiIvPg0KPC9nPg0KPHBhdGggc3R5bGU9ImZpbGw6I0FDQUJCMTsiIGQ9Ik0yNTMuMDUzLDE4LjMyNGMtMi4xNDgtMS4yNC0yLjE0OC0zLjI3NSwwLTQuNTJjMi4xNDgtMS4yNDcsNS42NjItMS4yNDYsNy44MDksMC4wMDENCgljMi4xNDcsMS4yNDcsMi4xNDcsMy4yODEsMCw0LjUyQzI1OC43MTUsMTkuNTY0LDI1NS4yMDEsMTkuNTY0LDI1My4wNTMsMTguMzI0eiIvPg0KPGNpcmNsZSBzdHlsZT0iZmlsbDojODk4ODkwOyIgY3g9IjI1Ni45NTgiIGN5PSI4LjAzMSIgcj0iOC4wMzEiLz4NCjxwb2x5Z29uIHN0eWxlPSJmaWxsOiMzNzhCNEY7IiBwb2ludHM9IjI1Ny44MjgsMjQuODQ3IDI1Ny44MjgsNzAuMTY0IDM0NS4xODcsMTIwLjYgMzY1Ljc1NCwxMDkuODE2IDM0Ni4xMzEsNzUuODI5ICIvPg0KPHBvbHlnb24gc3R5bGU9ImZpbGw6IzJCNzQzRjsiIHBvaW50cz0iMjU0LjE3MSw4MS40OTUgMjU0LjE3MSwxMjYuODEgMTY2LjgxMywxNzcuMjQ3IDE0Ni4yNDYsMTY2LjQ2MiAxNjUuODY5LDEzMi40NzUgIi8+DQo8L3N2Zz4=";
        var iconoBlinkYellow = new L.icon({
            iconUrl: svgHito,
            iconSize: [48, 48]
        });
        layerGrupoBusqueda = new L.LayerGroup();
        
        for (var j = 0; j < nroGruposLista; j++) {
            var lista = gruposLista[j].split("~");
            var nroReg1 = lista.length;
            var campos = lista[0].split("|");
            var idGrupo = campos[0];
            var eServicio = campos[1];
            var color = campos[2];
            var grosor = campos[3];
            var styleLayout = campos[4];

            if (eServicio == "0") {
                for (var i = 1; i < nroReg1; i++) {
                    var capa = lista[i];
                    var subCampos = capa.split("|");

                    try {
                        L.geoJSON(JSON.parse(subCampos[0]), {
                            style: function (feature) {
                                switch (grosor) {
                                    case '0.75':
                                        return {
                                            color: color,
                                            weight: 0.75,
                                            dashArray: styleLayout
                                        };
                                        break;
                                    case '10':
                                        return {
                                            color: color,
                                            weight: 5,
                                            dashArray: styleLayout
                                        };
                                        break;
                                }
                            },
                            onEachFeature: function (feature, layer) {
                                var tipoGeom = feature.geometry.type;
                                var props = layer.feature.p;
                                props.id = subCampos[1];
                                props.g = idGrupo;
                                if (subCampos[5] != undefined) {
                                    props.name = subCampos[5];
                                } else {
                                    props.name = "";
                                }
                                var latlng, pos;
                                var coordenadas = feature.geometry.coordinates;
                                var latitud, longitud;
                                try {
                                    pos = Math.floor(coordenadas.length / 2);
                                    latlng = coordenadas[pos];
                                    if (latlng.length == 2) {
                                        latitud = latlng[1];
                                        longitud = latlng[0];
                                    } else {
                                        pos = Math.floor(latlng.length / 2);
                                        var item = latlng[pos];
                                        if (item.length == 2) {
                                            latitud = item[1];
                                            longitud = item[0];
                                        } else {
                                            pos = Math.floor(item.length / 2);
                                            var item = item[pos];
                                            if (item.length == 2) {
                                                latitud = item[1];
                                                longitud = item[0];
                                            } else {
                                                pos = Math.floor(item.length / 2);
                                                var item = item[pos];
                                                if (item.length == 2) {
                                                    latitud = item[1];
                                                    longitud = item[0];
                                                }

                                            }
                                        }
                                    }
                                    mapa.setView([latitud, longitud], 12);

                                } catch (error) {
                                    //console.log("tipoGeom: " + tipoGeom);
                                    //console.log("coordenadas: ", coordenadas);
                                    //console.log("latitud: ", latitud);
                                    //console.log("longitud: ", longitud);
                                    //console.log("error: " + error);
                                }

                            },
                            pointToLayer: function (feature, latlng) {
                                var circulo;
                                if (subCampos[2] == "3") {
                                    circulo = L.marker(latlng, {
                                        icon: iconoBlinkYellow
                                    });
                                } else {
                                    circulo = L.circle(latlng, 200, {
                                        color: color,
                                        opacity: 0.75,
                                        weight: 1.5,
                                        fillColor: color,
                                        fillOpacity: 0.25,
                                        bubblingMouseEvents: false
                                    });
                                }
                                return circulo.on({
                                    click: function (e) {
                                        popupCirculo(e, feature);
                                    }
                                });
                            }
                        }).bindTooltip(function (layer) {
                            return layer.feature.p.name;
                        }, {
                            permanent: true,
                            direction: "left",
                            className: "countryLabel"
                        }).openTooltip().addTo(layerGrupoBusqueda);
                    } catch (error) {
                        console.log(error);
                    }
                }
                layerGrupoBusqueda.addTo(mapa);
            }
        }
    }
}

function mostrarRptaListarBusquedaGlobal(rpta) {
    if (rpta) {
        if (layerGrupoBusqueda != null) layerGrupoBusqueda.remove(mapa);
        rpta = rpta + "^";
        var gruposLista = rpta.split("^");
        var nroGruposLista = gruposLista.length - 1;

        var iconoBlinkYellow = new L.icon({
            iconUrl: hdfRaiz.value + "Icons/Ripple-1.7s-36_yellow.svg",
            iconSize: [48, 48]
        });

        for (var j = 0; j < nroGruposLista; j++) {
            layerGrupoBusqueda = new L.LayerGroup();

            var lista = gruposLista[j].split("~");
            var nroReg1 = lista.length;
            var campos = lista[0].split("|");
            var idGrupo = campos[0];
            var eServicio = campos[1];
            var color = campos[2];
            var grosor = campos[3];
            var styleLayout = campos[4];

            if (eServicio == "0") {
                for (var i = 1; i < nroReg1; i++) {
                    var capa = lista[i];
                    var subCampos = capa.split("|");

                    try {
                        L.geoJSON(JSON.parse(subCampos[0]), {
                            style: function (feature) {
                                switch (grosor) {
                                    case '0.75':
                                        return {
                                            color: color,
                                            weight: 0.75,
                                            dashArray: styleLayout
                                        };
                                        break;
                                    case '10':
                                        return {
                                            color: color,
                                            weight: 5,
                                            dashArray: styleLayout
                                        };
                                        break;
                                }
                            },
                            onEachFeature: function (feature, layer) {
                                var tipoGeom = feature.geometry.type;
                                var props = layer.feature.p;
                                props.id = subCampos[1];
                                props.g = idGrupo;
                                var latlng, pos;
                                var coordenadas = feature.geometry.coordinates;
                                var latitud, longitud;
                                try {
                                    pos = Math.floor(coordenadas.length / 2);
                                    latlng = coordenadas[pos];
                                    if (latlng.length == undefined) {
                                        latitud = coordenadas[1];
                                        longitud = coordenadas[0];
                                    } else {
                                        if (latlng.length == 2) {
                                            latitud = latlng[1];
                                            longitud = latlng[0];
                                        } else {
                                            pos = Math.floor(latlng.length / 2);
                                            var item = latlng[pos];
                                            if (item.length == 2) {
                                                latitud = item[1];
                                                longitud = item[0];
                                            } else {
                                                pos = Math.floor(item.length / 2);
                                                var item = item[pos];
                                                if (item.length == 2) {
                                                    latitud = item[1];
                                                    longitud = item[0];
                                                } else {
                                                    pos = Math.floor(item.length / 2);
                                                    var item = item[pos];
                                                    if (item.length == 2) {
                                                        latitud = item[1];
                                                        longitud = item[0];
                                                    }
                                                }
                                            }
                                        }
                                    }
                                    if (interfServ.indexOf(idGrupo) > -1) {
                                        mapa.setView([latitud, longitud], 20);
                                    } else {
                                        mapa.setView([latitud, longitud], 12);
                                    }
                                } catch (error) {}
                            },
                            pointToLayer: function (feature, latlng) {
                                var circulo;
                                if (subCampos[2] == "3") {
                                    circulo = L.marker(latlng, {
                                        icon: iconoBlinkYellow
                                    });
                                } else {
                                    circulo = L.circle(latlng, 200, {
                                        color: color,
                                        opacity: 0.75,
                                        weight: 1.5,
                                        fillColor: color,
                                        fillOpacity: 0.25,
                                        bubblingMouseEvents: false
                                    });
                                }
                                return circulo.on({
                                    click: function (e) {
                                        popupCirculo(e, feature);
                                    }
                                });
                            }
                        }).addTo(layerGrupoBusqueda);
                    } catch (error) {
                        console.log(error);
                    }
                }
            }
            layerGrupoBusqueda.addTo(mapa);
        }
    }
}

function mostrarRptaListarBusqueda(rpta) {
    if (rpta) {
        var mayorUnaRpt = rpta.split('^');
        var nroReg = mayorUnaRpt.length;
        if (mayorUnaRpt[0] != "1") {
            var listaBusqueda = mayorUnaRpt[1].split('~');
            var nRegistros = listaBusqueda.length;
            var html = "";
            if (nRegistros > 0) {
                var campos = [];
                for (var i = 0; i < nRegistros; i++) {
                    campos = listaBusqueda[i].split('|');
                    html += "<option data-id='";
                    html += campos[0];
                    html += "|";
                    html += campos[1];
                    html += "' title='";
                    html += campos[2];
                    html += "'>";
                    html += campos[2];
                    html += "</option>";
                }
                var divBusqueda, lstBusqueda;
                if (mayorUnaRpt[0] > "9990") {
                    divBusqueda = document.getElementById("divBusqueda");
                    lstBusqueda = document.getElementById("lstBusqueda");
                } else {
                    divBusqueda = document.getElementById("divBusqueda2");
                    lstBusqueda = document.getElementById("lstBusqueda2");
                }
                lstBusqueda.innerHTML = html;
                divBusqueda.style.display = "block";
            }
        } else {
            var txtBuscaPACRI = document.getElementById("txtBuscaPACRI");
            var divBusqueda2 = document.getElementById("divBusqueda2");
            divBusqueda2.style.display = "none";
            txtBuscaPACRI.style.display = "none";
            txtBuscaPACRI.value = "";
            var datos = "";
            for (var i = 1; i < nroReg; i++) {
                datos += mayorUnaRpt[i];
                if (i != nroReg-1) datos += "^";
            }
            mostrarRptaListarBusquedaCoordenadas(datos);
        }
    } else {
        var txtBuscaPACRI = document.getElementById("txtBuscaPACRI");
        var divBusqueda2 = document.getElementById("divBusqueda2");
        txtBuscaPACRI.value = "";
        txtBuscaPACRI.style.display = "none";
        divBusqueda2.style.display = "none";
        if (ctlTextbox != null) ctlTextbox.remove(mapa);
        if (ctlButtonSearch == null) ctlButtonSearch.addTo(mapa);
        Alerta.Mensaje(divAlerta, "Mensaje", "No se encontro registro en la busqueda...", "Error46", false);
    }
}

function configurarBotonesMenu() {
    btnExtCirculo.onclick = btnExtTriang.onclick = btnExtRectan.onclick = btnExtPoligo.onclick = btnExtLibre.onclick = btnExtLimpia.onclick = function () {
        tipoDibujo = this.getAttribute("data-tipo");
        borrarDibujo();
    }

    cboExtSeleccion.onchange = function () {
        borrarDibujo();
        var dato = cboExtSeleccion.value;
        if (dato == "0") {
            divEscogeCapaDown2.style.display = "none";
            divExtraDataArea2.style.display = "inline";
        } else if (dato == "1") {
            divExtraDataArea2.style.display = "none";
            divEscogeCapaDown2.style.display = "inline";
        }
    }

    btnExtDescarga.onclick = function () {
        var datoRpta = cboExtSeleccion.value;
        var data = "";
        var seleccion = "";
        if (datoRpta == "1") {
            var seleccion = cboEscogeCapaDown.selectedIndex;
            if (seleccion == "-1") {
                Alerta.Mensaje(divAlerta, "Mensaje", "Debe seleccionar una capa para descargar...", "Error47", false);
                return;
            }
            data = cboEscogeCapaDown.value + ".0";
            seleccion = "capa";
        } else if (datoRpta == "0") {
            if (objGeom == null && poligono == null && poligonoLibre == null) {
                Alerta.Mensaje(divAlerta, "Mensaje", "Debe seleccionar un area con datos para descargar...", "ErrorShape01", false);
                return;
            }
            seleccion = "area";
        }
        
        if (seleccion == "area") {
            var rptaGeomGrupoCapa = {};
            switch (tipoGeometria) {
                case "C":
                    rptaGeomGrupoCapa = buscarEnCirculo();
                    break;
                case "R":
                    rptaGeomGrupoCapa = buscarEnRectangulo(objGeom);
                    break;
                case "T":
                    rptaGeomGrupoCapa = buscarEnTriangulo();
                    break;
                case "P":
                    rptaGeomGrupoCapa = buscarEnRectangulo(poligono);
                    break;
                case "L":
                    rptaGeomGrupoCapa = buscarEnRectangulo(poligonoLibre);
                    break;
            }
            var grupos = Object.keys(rptaGeomGrupoCapa);
            var nGrupos = grupos.length;
            var idGrupo = "";
            var aCapas = [];
            var nCapas = 0;
            for (var i = 0; i < nGrupos; i++) {
                idGrupo = grupos[i];
                data += idGrupo;
                data += ".";
                aCapas = rptaGeomGrupoCapa[idGrupo];
                nCapas = aCapas.length;
                for (var j = 0; j < nCapas; j++) {
                    data += aCapas[j];
                    if (j < nCapas - 1) data += ".";
                }
                if (i < nGrupos - 1) data += ":";
            }
        }
        if (data != "" && data != undefined) {
            sessionStorage.setItem("datoShepe01", data);
            Alerta.Mensaje(divAlerta, "Mensaje", "Realmente desea descargar el archivo ...?", "AntesDescargarArchivo");
        } else {
            var data = sessionStorage.getItem("datoShepe01");
            if (data != "") {
                descargarFileShapes(data);
            } else {
                Alerta.Mensaje(divAlerta, "Mensaje", "Debe seleccionar una seccion que contenga capas...", "Error48", false);
            }
        }
    }
}

function aceptarAlerta(id) {
    if (id == "AntesDescargarArchivo") {
        var data = sessionStorage.getItem("datoShepe01");
        descargarFileShapes(data);
    }
    if (id == "DescargaManualPDF") {
        Http.get("Mapa/descargarManual", function (rpta) {
            if (rpta.size > 0) {
                var blob = new Blob([rpta], { "type": "application/pdf" });
                var link = document.createElement("a")
                link.download = "ManualMapaInteractivo.pdf";
                link.href = URL.createObjectURL(blob);
                link.click();
            }
        }, "blob");
    }
    if (id == "CerrarLogin") {
        var iconLogin = document.getElementById("spnIconLogin");
        var textLogin = document.getElementById("spnTextLogin");
        var spnTextLoginDatos = document.getElementById("spnTextLoginDatos");
        textLogin.innerText = "Log in";
        spnTextLoginDatos.innerText = "";
        iconLogin.classList.remove("icon-menu-login-in");
        iconLogin.classList.add("icon-menu-login");
        ctlBonto = [];
        ctlBonto = ctlBotonInicial;
        controlBotonesMenu();
    }
}

function descargarFileShapes(data) {
    divContainerMensaje.style.display = "inline";
    var tipoGeomDown = cboEscogeTipoDato.value;
    var frm = new FormData();
    if (tipoGeomDown != 2) {
        var carpeta = "SHP_" + generate_uuidv4();
        var datos = tipoGeomDown + "|" + carpeta + "|" + data;
        frm.append("Data", datos);
        Http.post("Mapa/calcularGeometria", function (rpta) {
            if (rpta.size > 0) {
                var blob = new Blob([rpta], { "type": "application/zip" });
                var link = document.createElement("a")
                link.download = carpeta + ".zip";
                link.href = URL.createObjectURL(blob);
                link.click();
                divContainerMensaje.style.display = "none";
                Http.get("Mapa/eliminarCarpetaShape?carpeta=" + carpeta, function (rpta) {
                    console.log("Resultado de eliminar cuando finaliza: " + rpta);
                });
            }
        }, frm, "blob");
    }
    else {
        frm.append("Data", data);
        Http.post("Mapa/descargarExcel", mostrarRptaDescargarExcel, frm, "blob");
    }
}

function generate_uuidv4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,
        function (c) {
            var uuid = Math.random() * 16 | 0, v = c == 'x' ? uuid : (uuid & 0x3 | 0x8);
            return uuid.toString(16);
        }
    );
}

function mostrarRptaDescargarExcel(rpta) {
    divContainerMensaje.style.display = "none";
    if (rpta.size > 0) {
        FileSystem.download(rpta, "tablaAtributiva.xlsx");
    }
}

function borrarDibujo() {
    if (objGeom != null) mapa.removeLayer(objGeom);
    if (poligono != null) mapa.removeLayer(poligono);
    if (poligonoLibre != null) mapa.removeLayer(poligonoLibre);
    objGeom = null;
    poligono = null;
    poligonoLibre = null;
}

function crearDibujo(lat, lng) {
    tipoGeometria = tipoDibujo;
    switch (tipoDibujo) {
        case "C":            
            if (tipoDibujoPer == "" || cMouseDown == 0) {
                borrarDibujo();
                cPoligono = 0;
                objGeom = L.circle([lat, lng], {
                    color: '#ff0000',
                    fillColor: '#f03',
                    fillOpacity: 0.5,
                    radius: 100000
                });
                objGeom.addTo(mapa);
            }
            break;
        case "R":
            if (tipoDibujoPer == "" || cMouseDown == 0) {
                borrarDibujo();
                cPoligono = 0;
                var c = 1;
                var bounds = [[lat - c, lng - 1.5 * c], [lat + c, lng + 1.5 * c]];
                objGeom = L.rectangle(bounds, { color: "#ff0000", weight: 2 });
                objGeom.addTo(mapa);
            }
            break;
        case "T":
            if (tipoDibujoPer == "" || cMouseDown == 0) {
                borrarDibujo();
                cPoligono = 0;
                var c = 1;
                var p1x = lat - c;
                var p1y = lng - c;
                var p2x = lat + c;
                var p2y = lng;
                var p3x = lat - c;
                var p3y = lng + c;
                var p1 = new L.LatLng(p1x, p1y),
                    p2 = new L.LatLng(p2x, p2y),
                    p3 = new L.LatLng(p3x, p3y),
                    polygonPoints = [p1, p2, p3];

                objGeom = new L.Polygon(polygonPoints);
                mapa.addLayer(objGeom);
            }
            break;
        case "P":
            var punto = new L.LatLng(lat, lng);
            if (cPoligono == 0) {
                poligono = new L.Polygon(punto);
                mapa.addLayer(poligono);
            }
            poligono.addLatLng(punto);
            cPoligono++;
            break;
    }
    if (tipoDibujo != "P") tipoDibujo = "";
    tipoDibujoPer = "";
}

function buscarEnCirculo() {
    var coordGrupo = {};
    var lstChecks = treeCapas.ObtenerListaChecks();
    var nCapaGrupo = ordenGrupo.length;
    var clave = "";
    var exito = false;
    var centro = objGeom.getLatLng();
    var radio = objGeom.getRadius();
    for (var i = 0; i < nCapaGrupo; i++) {
        clave = ordenGrupo[i];
        if (clave in lstChecks) {
            var layerGrupo = grupos[clave];
            var coordCapas = [];
            layerGrupo.getLayers().forEach(function (layer) {
                if ("toGeoJSON" in layer) {
                    exito = false;
                    var featureCapa = layer.toGeoJSON().features[0];
                    var idCapa = featureCapa.p.id;
                    var tipo = featureCapa.p.tipo;
                    var coordenadas = featureCapa.geometry.coordinates;
                    if (tipo == "1") {
                        var punto = new L.LatLng(coordenadas[1], coordenadas[0]);
                        var distancia = punto.distanceTo(centro);
                        if (distancia <= radio) {
                            exito = true;
                        }
                    } else {
                        coordenadas.forEach(function (c) {
                            if (c.length == 2 && !Array.isArray(c[0]) && !Array.isArray(c[1])) {
                                var punto = new L.LatLng(c[1], c[0]);
                                var distancia = punto.distanceTo(centro);
                                if (distancia <= radio) {
                                    exito = true;
                                    return false;
                                }
                            }
                        });
                    }
                    if (exito) {
                        coordCapas.push(idCapa);
                    }
                }
            });
            if (coordCapas.length > 0) coordGrupo[clave] = coordCapas;
        }
    }
    return coordGrupo;
}

function buscarEnTriangulo() {
    var coordGrupo = {};
    var lstChecks = treeCapas.ObtenerListaChecks();
    var nCapaGrupo = ordenGrupo.length;
    var clave = "";
    var exito = false;

    for (var i = 0; i < nCapaGrupo; i++) {
        clave = ordenGrupo[i];
        if (clave in lstChecks) {
            var layerGrupo = grupos[clave];
            var coordCapas = [];
            layerGrupo.getLayers().forEach(function (layer) {
                if ("toGeoJSON" in layer) {
                    exito = false;
                    var featureCapa = layer.toGeoJSON().features[0];
                    var idCapa = featureCapa.p.id;
                    var tipo = featureCapa.p.tipo;
                    var coordenadas = featureCapa.geometry.coordinates;
                    if (tipo == "1") {
                        var punto = new L.LatLng(coordenadas[1], coordenadas[0]);
                        if (objGeom.contains(punto)) {
                            exito = true;
                        }
                    } else {
                        coordenadas.forEach(function (c) {
                            if (c.length == 2 && !Array.isArray(c[0]) && !Array.isArray(c[1])) {
                                var lat = c[1];
                                var lng = c[0];
                                var punto = new L.LatLng(lat, lng);
                                if (objGeom.contains(punto)) {
                                    exito = true;
                                    return false;
                                }
                            }
                        });
                    }
                    if (exito) {
                        coordCapas.push(idCapa);
                    }
                }
            });
            if (coordCapas.length > 0) coordGrupo[clave] = coordCapas;
        }
    }
    return coordGrupo;
}

function buscarEnRectangulo(objGeometria) {
    var coordGrupo = {};
    var lstChecks = treeCapas.ObtenerListaChecks();
    var nCapaGrupo = ordenGrupo.length;
    var clave = "";
    var exito = false;
    var perimetro = objGeometria.getBounds();
    var lat1 = perimetro._northEast.lat;
    var lng1 = perimetro._northEast.lng;
    var lat2 = perimetro._southWest.lat;
    var lng2 = perimetro._southWest.lng;

    for (var i = 0; i < nCapaGrupo; i++) {
        clave = ordenGrupo[i];
        if (clave in lstChecks) {
            var layerGrupo = grupos[clave];
            var coordCapas = [];
            layerGrupo.getLayers().forEach(function (layer) {
                if ("toGeoJSON" in layer) {
                    exito = false;
                    var featureCapa = layer.toGeoJSON().features[0];
                    var idCapa = featureCapa.p.id;
                    var tipo = featureCapa.p.tipo;
                    var coordenadas = featureCapa.geometry.coordinates;
                    if (tipo == "1") {
                        var lat = coordenadas[1];
                        var lng = coordenadas[0];
                        if (lat >= lat2 && lat <= lat1 && lng >= lng2 && lng <= lng1) {
                            exito = true;
                        }
                    } else {
                        coordenadas.forEach(function (c) {
                            if (c.length == 2 && !Array.isArray(c[0]) && !Array.isArray(c[1])) {
                                var lat = c[1];
                                var lng = c[0];
                                if (lat >= lat2 && lat <= lat1 && lng >= lng2 && lng <= lng1) {
                                    exito = true;
                                    return false;
                                }
                            }
                        });
                    }
                    if (exito) {
                        coordCapas.push(idCapa);
                    }
                }
            });
            if (coordCapas.length > 0) coordGrupo[clave] = coordCapas;
        }
    }
    return coordGrupo;
}

function estadisticas(rpta) {
    var tablas = rpta.split("¬");
    var ntablas = tablas.length;

    L.Control.ControlEstadisticaHTML = L.Control.extend({
        options: {
            position: 'topright'
        },
        onAdd: function () {
            var container = L.DomUtil.create('div', 'hello-world-button-interior');
            var divRpta = L.DomUtil.create('a', 'leaflet-control-button', container);
            var html = "";
            html += "<div id='pnLogo' style='cursor:move;background-color:white;'>";
            html += "<div class='row' style='margin-left:5px'>";
            html += "<div class='divPrincipalReport'><img src='/Images/Logo_PVNx40.jpg'/><button id='btnEstadistica' class='bottomMapa'><i class='icon-colapsed'></i></button></div>";
            html += "</div>";
            html += "<div class='row' style='margin-left:5px;display:inline' id='divResult'>";
            html += "<div id='divTotal' style='font-size: 0.68em;color:black;'>";
            html += "<table id='tab_resumen'>";
            html += "<thead style='color:black;background-color:white;font-weight:bold;'>";
            html += "<tr><th colspan='9' style='font-size:12px;font-weight:bold'>RED VIAL NACIONAL</th></tr>";
            html += "</thead>";

            for (var t = 0; t < ntablas; t++) {
                var existeTabla = tablas[t];
                if (existeTabla != "") {
                    var filas = existeTabla.split("~");
                    var nroFilas = filas.length;
                    var campos = [];
                    var nroCampos;
                    if (nroFilas > 1) {
                        campos = filas[0].split("|");
                        html += "<tbody id='tb1";
                        html += campos[0];
                        html +="'>";
                        html += "<tr><td colspan='9' style='border:0'><br></td></tr>";
                        html += "<tr>";
                        html += "<td rowspan='3' style='font-weight:bold;color:white;background-color:#C00000;border-top:1px solid #D3D3D3;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;'>";
                        html += campos[1];
                        html += "</td>";
                        html += "<td colspan='4' style='font-weight:bold;color:white;background-color:#C00000;border-top:1px solid #D3D3D3;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;'>Definitiva</td>";
                        html += "<td colspan='2' style='font-weight:bold;color:white;background-color:#A6A6A6;border-top:1px solid #808080;border-left:1px solid #808080;border-right:1px solid #808080;'>Temporal</td>";
                        html += "<td rowspan='3' style='font-weight:bold;color:white;background-color:black;border-top:1px solid #A6A6A6;border-left:1px solid #A6A6A6;border-right:1px solid #A6A6A6;'>&nbsp;&nbsp;TOTAL&nbsp;&nbsp;</td>";
                        html += "<td rowspan='3' style='font-weight:bold;color:white;background-color:black;border-top:1px solid #A6A6A6;border-left:1px solid #A6A6A6;border-right:1px solid #A6A6A6;'>&nbsp;&nbsp;%&nbsp;&nbsp;</td>";
                        html += "</tr>";
                        html += "<tr>";
                        html += "<td rowspan='2' style='font-weight:bold;color:white;background-color:#C00000;border-top:1px solid #D3D3D3;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;'>No concesionada</td>";
                        html += "<td rowspan='2' style='font-weight:bold;color:white;background-color:#C00000;border-top:1px solid #D3D3D3;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;'>Concesionada</td>";
                        html += "<td rowspan='2' style='font-weight:bold;color:white;background-color:#C00000;border-top:1px solid #D3D3D3;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;'>&nbsp;&nbsp;Total&nbsp;&nbsp;</td>";
                        html += "<td rowspan='2' style='font-weight:bold;color:white;background-color:#C00000;border-top:1px solid #D3D3D3;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;'>&nbsp;&nbsp;%&nbsp;&nbsp;</td>";
                        html += "<td rowspan='2' style='font-weight:bold;color:white;background-color:#A6A6A6;border-top:1px solid #808080;border-left:1px solid #808080;border-right:1px solid #808080;'>&nbsp;&nbsp;RNT&nbsp;&nbsp;</td>";
                        html += "<td rowspan='2' style='font-weight:bold;color:white;background-color:#A6A6A6;border-top:1px solid #808080;border-left:1px solid #808080;border-right:1px solid #808080;'>&nbsp;&nbsp;%&nbsp;&nbsp;</td>";
                        html += "</tr>";
                        html += "</tbody>";
                    }
                    html += "<tbody id='tb2";
                    html += campos[0];
                    html += "'>";
                    var titulo2 = campos[1].toLowerCase();
                    for (var i = 1; i < nroFilas; i++) {
                        campos = filas[i].split("|");
                        nroCampos = campos.length;
                        html += "<tr id='t";
                        html += campos[0];
                        html += "' style='";
                        switch (campos[1].toLowerCase()) {
                            case "existente":
                                if (titulo2 == "autopistas") {
                                    html += "";
                                } else {
                                    html += "font-weight:bold;color:white;background-color:#404040;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;";
                                }
                                break;
                            case "proyectada":
                                if (titulo2 == "autopistas") {
                                    html += "";
                                } else {
                                    html += "font-weight:bold;color:white;background-color:#404040;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;";
                                }
                                break;
                            case "pavimentado":
                                html += "font-weight:bold;color:black;background-color:#F2DCDB;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;";
                                break;
                            case "no pavimentado":
                                html += "font-weight:bold;color:black;background-color:#F2DCDB;border-left:1px solid #D3D3D3;border-right:1px solid #D3D3D3;";
                                break;
                            case "total (km)":
                                html += "font-weight:bold;color:black;background-color:#D9D9D9;border:1px solid #D3D3D3;";
                                break;
                        }
                        html += "'>";
                        for (var j = 1; j < nroCampos; j++) {
                            html += "<td style='text-align:";
                            html += (j == 1 ? "left" : "right");
                            if (j == 1 && campos[0].toLowerCase() == "total (km)") {
                                html += ";font-weight:bold;color:white;background-color:black;border-top:1px solid #A6A6A6;border-left:1px solid #A6A6A6;border-right:1px solid #A6A6A6;";
                            }
                            html += "'>";
                            html += campos[j];
                            html += "</td>";
                        }
                        html += "</tr>";
                    }
                    html += "</tbody>";
                }
            }
            html += "</table>";
            html += "</div>";
            html += "</div>";
            html += "</div>";
            divRpta.innerHTML = html;
            L.DomEvent.disableClickPropagation(divRpta);
            return container;
        },
        onRemove: function () { },
    });

    controlEstadistica = new L.Control.ControlEstadisticaHTML();
    controlEstadistica.addTo(mapa);

    var btnEstadistica = document.getElementById("btnEstadistica");
    btnEstadistica.onclick = function () {
        var divResult = document.getElementById("divResult");
        var visible = divResult.style.display;
        if (visible == "inline") {
            divResult.style.display = "none";
        } else {
            divResult.style.display = "inline";
        }
    }

    ocultarEstadisticaGrupo("10013");
    ocultarEstadisticaGrupo("10018");
    ocultarFilasEstadisticaGrupo("10013");
    ocultarFilasEstadisticaGrupo("10018");
    configurarEstadisticaGrupo();
}

function ocultarFilasEstadisticaGrupo(idGrupo) {
    var tb2 = document.getElementById("tb2" + idGrupo);
    if (tb2 != null) {
        var filas = tb2.rows;
        var nFilas = filas.length - 1;
        for (var i = 0; i < nFilas; i++) {
            filas[i].style.display = "none";
        }
    }
}

function ocultarEstadisticaGrupo(id) {
    var tb1 = document.getElementById("tb1" + id);
    if(tb1 != null) tb1.style.display = "none";
    var tb2 = document.getElementById("tb2" + id);
    if (tb2 != null) tb2.style.display = "none";
    

}

function mostrarEstadisticaGrupo(id) {
    var tb1 = document.getElementById("tb1" + id);
    if (tb1 != null) tb1.style.display = "table-row-group";
    var tb2 = document.getElementById("tb2" + id);
    if (tb2 != null) tb2.style.display = "table-row-group";
}

function iniciarCombosUbigeo() {
    var cboDepartamento = document.getElementById("cboDepartamento");
    var cboProvincia = document.getElementById("cboProvincia");
    var cboDistrito = document.getElementById("cboDistrito");
    if (cboDepartamento != null && cboProvincia != null && cboDistrito != null) {
        cboProvincia.innerHTML = "";
        cboDistrito.innerHTML = "";
        cboDepartamento.onchange = function () {
            listarProvincias();
        }
        cboProvincia.onchange = function () {
            listarDistritos();
        }
    }
    
}

function listarProvincias() {
    var cboDpto = document.getElementById("cboDepartamento");
    var cboProv = document.getElementById("cboProvincia");
    if (cboDpto != null && cboProv != null) {
        var idDptoSel = cboDpto.value;
        var nRegistros = listaProv.length;
        var campos = [];
        var html = "";
        html += "<option value=''>Seleccione</option>";
        for (var i = 0; i < nRegistros; i++) {
            campos = listaProv[i].split("|");
            if (campos[0].substr(0, 2) == idDptoSel) {
                html += "<option value='";
                html += campos[0];
                html += "'>";
                html += campos[1];
                html += "</option>";
            }
        }
        cboProv.innerHTML = html;
        listarDistritos();
    }
}

function listarDistritos() {
    var cboDpto = document.getElementById("cboDepartamento");
    var cboProv = document.getElementById("cboProvincia");
    var cboDist = document.getElementById("cboDistrito");
    if (cboDpto != null && cboProv != null && cboDist != null) {
        var idProvSel = cboProv.value;
        var nRegistros = listaDist.length;
        var campos = [];
        var html = "";
        html += "<option value=''>Seleccione</option>";
        for (var i = 0; i < nRegistros; i++) {
            campos = listaDist[i].split("|");
            if (campos[0].substr(0, 4) == idProvSel) {
                html += "<option value='";
                html += campos[0];
                html += "'>";
                html += campos[1];
                html += "</option>";
            }
        }
        cboDist.innerHTML = html;
    }
}
