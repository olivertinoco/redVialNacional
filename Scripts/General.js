var Http = (function () {
    function Http() {
    }
    Http.get = function (url, callback, tipoRpta, mensaje) {
        requestServer(url, "get", callback, null, tipoRpta, mensaje);
    }
    Http.post = function (url, callback, data, tipoRpta, mensaje) {
        requestServer(url, "post", callback, data, tipoRpta, mensaje);
    }
    function requestServer(url, metodoHttp, callback, data, tipoRpta, mensaje) {
        var xhr = new XMLHttpRequest();
        xhr.open(metodoHttp, hdfRaiz.value + url);
        if (tipoRpta != null) xhr.responseType = tipoRpta;
        xhr.onloadstart = function () {
            //if (mensaje) {
            //    divContainer.style.display = "inline";
            //    divMensaje.innerText = mensaje;
            //}
        }
        xhr.onreadystatechange = function () {
            if (xhr.status == 200 && xhr.readyState == 4) {
                //if (mensaje) {
                //    divContainer.style.display = "none";
                //    divMensaje.innerText = "";
                //}
                if (tipoRpta != null) callback(xhr.response);
                else callback(xhr.responseText);
            }
        }
        if (data != null) xhr.send(data);
        else xhr.send();
    }
    return Http;
})();

var GUI = (function () {
    function GUI() {
    }

    GUI.Grilla = function (div, lista, id, botones, mensajeRegistros, indices, ayudas, tieneCheck, subtotales, registrosPagina, paginasBloque, tieneFiltros, tieneExportacion, tieneImprimir, tieneNuevoEditar,
        tieneEliminar, tieneDetalle, ocultarNuevo, ocultarId, tituloReporte, listaBold, listaLineas, tieneOrden) {
        var matriz = [];
        var nRegistros = lista.length;
        var nCampos;
        botones = (botones == null ? [] : botones);
        var nBotones = botones.length;
        var filaActual = null;
        var tipos = [];
        indices = (indices == null ? [] : indices);
        ayudas = (ayudas == null ? [] : ayudas);
        tieneCheck = (tieneCheck == null ? false : tieneCheck);
        subtotales = (subtotales == null ? [] : subtotales);
        registrosPagina = (registrosPagina == null ? 20 : registrosPagina);
        paginasBloque = (paginasBloque == null ? 10 : paginasBloque);
        tieneFiltros = (tieneFiltros == null ? true : tieneFiltros);
        tieneExportacion = (tieneExportacion == null ? true : tieneExportacion);
        tieneImprimir = (tieneImprimir == null ? true : tieneImprimir);
        tieneNuevoEditar = (tieneNuevoEditar == null ? false : tieneNuevoEditar);
        tieneEliminar = (tieneEliminar == null ? false : tieneEliminar);
        tieneDetalle = (tieneDetalle == null ? false : tieneDetalle);
        ocultarNuevo = (ocultarNuevo == null ? false : ocultarNuevo);
        ocultarId = (ocultarId == null ? true : ocultarId);
        listaBold = (listaBold == null ? [] : listaBold);
        listaLineas = (listaLineas == null ? [] : listaLineas);
        tieneOrden = (tieneOrden == null ? true : tieneOrden);
        //console.log(ocultarId);

        //Subtotales
        var totales = [];
        //Checks
        var idsChecks = [];
        var filasChecks = [];
        //Ordenacion
        var tipoOrden = 0; //0: ascendente, 1: descendente
        var colOrden = 0; //0: Primera Columna, 1: Segunda Columna
        //Paginacion Simple
        var indicePagina = 0;
        //Paginacion Por Bloques
        var indiceBloque = 0;
        iniciarGrilla();

        function filtrarMatriz() {
            indicePagina = 0;
            indiceBloque = 0;
            crearMatriz();
            mostrarMatriz();
        }

        function iniciarGrilla() {
            crearTabla();
            filtrarMatriz();
        }

        function crearTabla() {
            var html = "";
            html += "<div style='padding: 12px 0 0'>";
            if (tieneFiltros) {
                html += "<button id='btnBorrarFiltro";
                html += id;
                html += "' class='BotonL'>Borrar Filtros</button>";
            }
            if (tieneExportacion) {
                html += "<button id='btnExportarTxt";
                html += id;
                html += "' class='BotonL'>Exp Txt</button>";
                html += "<button id='btnExportarXlsx";
                html += id;
                html += "' class='BotonL'>Exp Xlsx</button>";
                html += "<button id='btnExportarDocx";
                html += id;
                html += "' class='BotonL'>Exp Docx</button>";
                html += "<button id='btnExportarPdf";
                html += id;
                html += "' class='BotonL'>Exp Pdf</button>";
            }
            if (tieneImprimir) {
                html += "<button id='btnImprimir";
                html += id;
                /*html += "' class='BotonL'>Imprimir</button>";*/
                html += "' class='BotonImprimir'>Imprimir</button>";
            }
            html += "</div>";
            html += "<div class='Mensaje'>";
            html += "<span>";
            html += mensajeRegistros;
            html += "</span>&nbsp;";
            html += "<span id='spnTotal";
            html += id;
            html += "'></span>";
            html += "</div>";
            html += "<div class='TablaPrincipal'>"
            html += "<table style='width:100%'>";
            var cabeceras = lista[0].split("|");
            var anchos = lista[1].split("|");
            tipos = lista[2].split("|");
            nCampos = cabeceras.length;
            html += "<thead>";
            html += "<tr class='FilaCabecera ";
            html += id;
            html += "'>";
            if (tieneCheck) {
                html += "<th style='width:30px'>";
                html += "<input id='chkCabecera ";
                html += id;
                html += "' type='checkbox'/>";
                html += "</th>";
            }
            for (var j = 0; j < nCampos; j++) {
                html += "<th style='width:";
                html += (+anchos[j]);
                html += "px;";
                if (ocultarId && j == 0) {
                    html += "display:none";
                }
                html += "'>";
                html += "<span class='Enlace ";
                html += id;
                html += "' data-orden='";
                html += j;
                html += "'>";
                html += cabeceras[j];
                html += "</span>";
                html += "&nbsp;";
                html += "<span></span>";
                if (tieneFiltros) {
                    html += "<br/>";
                    if (indices.length > 0 && indices.indexOf(j) > -1) {
                        html += "<select class='";
                        html += id;
                        html += " Cabecera Combo'></select>";
                    }
                    else {
                        html += "<input type='text' class='";
                        html += id;
                        html += " Cabecera Texto'/>";
                    }
                }
                html += "</th>";
            }
            if (nBotones > 0) {
                for (var j = 0; j < nBotones; j++) {
                    html += "<th style='width:30px'>";
                    html += "</th>";
                }
            }
            if (tieneNuevoEditar) {
                html += "<th style='width:30px'>";
                if (!ocultarNuevo) {
                    //html += "<img id='btnNuevo";
                    //html += id;
                    //html += "' src='";
                    //html += hdfRaiz.value;
                    //html += "Images/Nuevo.png' class='Icono Centro NoImprimir' title='Nuevo'/>";

                    html += "<div id='btnNuevo";
                    html += id;
                    html += "' class='";
                    html += "Icono Centro NoImprimir' title='Nuevo'>";
                    html += "<i class='fa-solid fa-user-plus'></i>";
                    html += "</div>";
                }
                html += "</th>";
            }
            if (tieneDetalle) {
                html += "<th style='width:30px'>";
                html += "</th>";
            }
            if (tieneEliminar) {
                html += "<th style='width:30px'>";
                html += "</th>";
            }
            html += "</tr>";
            html += "</thead>";
            html += "<tbody id='tbData";
            html += id;
            html += "'>";
            html += "</tbody>";
            html += "<tfoot class='FooterPrincipal'>";
            if (subtotales.length > 0) {
                var nCols = (tieneCheck ? nCampos + 1 : nCampos);
                var n = (tieneCheck ? 1 : 0);
                html += "<tr class='FilaCabecera'>";
                var ccs = 0;
                for (var j = 0; j < nCols; j++) {
                    html += "<th class='Derecha'";
                    if (subtotales.indexOf(j - n) > -1) {
                        html += " id='total";
                        html += id;
                        html += subtotales[ccs];
                        html += "'";
                        ccs++;
                    }
                    if (ocultarId && j == 0) {
                        html += " style='display:none'";
                    }
                    html + ">";
                    if (subtotales.indexOf(j - n) > -1) {
                        html += "0";
                    }
                    html += "</th>";
                }
                if (tieneNuevoEditar) html += "<th></th>";
                if (tieneDetalle) html += "<th></th>";
                if (tieneEliminar) html += "<th></th>";
                html += "</tr>";
            }
            var nCols = (tieneCheck ? nCampos + 1 : nCampos);
            nCols = (tieneNuevoEditar ? nCols + 1 : nCols);
            nCols = (tieneDetalle ? nCols + 1 : nCols);
            nCols = (tieneEliminar ? nCols + 1 : nCols);
            html += "<tr>";
            html += "<td id='tdPagina";
            html += id;
            html += "' colspan='";
            html += nCols;
            html += "' class='Centro'>";
            html += "</td>";
            html += "</tr>";
            html += "</tfoot>";
            html += "</table>"
            html += "</div>"
            div.innerHTML = html;
            if (indices.length > 0) llenarCombos();
            configurarOrden();
        }

        function llenarCombos() {
            var combos = document.getElementsByClassName(id + " Cabecera Combo");
            var nCombos = combos.length;
            for (var j = 0; j < nCombos; j++) {
                GUI.Combo(combos[j], ayudas[j], "Todos");
            }
        }

        function crearMatriz() {
            matriz = [];
            var campos = [];
            var fila = [];
            var esNumero = false;
            var esFecha = false;
            if (subtotales.length > 0) {
                totales = [];
                var nSubtotales = subtotales.length;
                for (var j = 0; j < nSubtotales; j++) {
                    totales.push(0);
                }
            }
            if (lista.length > 3 && lista[3] != "") {
                var cabeceras = document.getElementsByClassName(id + " Cabecera");
                var nCabeceras = cabeceras.length;
                var valores = [];
                for (var j = 0; j < nCabeceras; j++) {
                    if (cabeceras[j].className.indexOf("Texto") > -1) {
                        valores.push(cabeceras[j].value.toLowerCase());
                    }
                    else {
                        valores.push(cabeceras[j].options[cabeceras[j].selectedIndex].text);
                    }
                }
                var exito = false;
                var ccs = 0;
                for (var i = 3; i < nRegistros; i++) {
                    campos = lista[i].split("|");
                    exito = true;
                    for (var j = 0; j < nCabeceras; j++) {
                        if (cabeceras[j].className.indexOf("Texto") > -1) {
                            exito = (valores[j] == "" || campos[j].toString().toLowerCase().indexOf(valores[j]) > -1);
                        }
                        else {
                            exito = (valores[j] == "Todos" || campos[j] == valores[j]);
                        }
                        if (!exito) break;
                    }
                    ccs = 0;
                    if (exito) {
                        fila = [];
                        for (var j = 0; j < nCampos; j++) {
                            esNumero = (tipos[j].indexOf("Int") > -1 || tipos[j].indexOf("Decimal") > -1);
                            esFecha = (tipos[j].indexOf("DateTime") > -1);
                            if (esNumero) {
                                fila.push(campos[j] * 1);
                            }
                            else if (esFecha) {
                                fila.push(crearFecha(campos[j]));
                            }
                            else {
                                fila.push(campos[j]);
                            }
                            if (subtotales.length > 0 && subtotales.indexOf(j) > -1) {
                                valor = fila[j];
                                if (listaBold.length == 0 || (listaBold.length > 0 && listaBold[i - 3] == "1")) {
                                    totales[ccs] += valor;
                                    ccs++;
                                }
                            }
                        }
                        matriz.push(fila);
                    }
                }
            }
            //console.log(matriz);
        }

        function crearFecha(strFecha) {
            var fechaDMY;
            var fechas = strFecha.split(" ");
            var fecha = fechas[0].split("/");
            var dia = fecha[0] * 1;
            var mes = +fecha[1] - 1;
            var anio = Number(fecha[2]);

            if (fechas.length > 1 && fechas[1] != "") {
                var hms = fechas[1].split(":");
                var ampm = fechas[2];
                var hora = hms[0] * 1;
                if (ampm == "PM") hora = hora + 12;
                var min = hms[1] * 1;
                var seg = hms[2] * 1;
                fechaDMY = new Date(anio, mes, dia, hora, min, seg);
            } else {
                fechaDMY = new Date(anio, mes, dia);
            }
            return fechaDMY;
        }

        function mostrarMatriz() {
            var html = "";
            var nRegMatriz = matriz.length;
            var esNumero = false;
            var esFecha = false;
            var esDecimal = false;
            var existeIdCheck = false;
            var inicio = indicePagina * registrosPagina;
            var fin = inicio + registrosPagina;
            for (var i = inicio; i < fin; i++) {
                if (i < nRegMatriz) {
                    html += "<tr class='FilaDatos ";
                    html += id;
                    html += "'";
                    if (listaBold.length > 0 && listaBold[i] == "1") {
                        html += " style='font-weight:bold'";
                    }
                    html += ">";
                    if (tieneCheck) {
                        existeIdCheck = (idsChecks.indexOf(matriz[i][0]) > -1);
                        html += "<td>";
                        html += "<input type='checkbox' class='Check ";
                        html += id;
                        html += "' ";
                        if (existeIdCheck) {
                            html += "checked='checked'";
                        }
                        html += "/>";
                        html += "</td>";
                    }
                    for (var j = 0; j < nCampos; j++) {
                        html += "<td class='";
                        esNumero = (tipos[j].indexOf("Int") > -1 || tipos[j].indexOf("Decimal") > -1);
                        esFecha = (tipos[j].indexOf("DateTime") > -1);
                        esDecimal = (tipos[j].indexOf("Decimal") > -1);
                        if (esNumero) {
                            html += "Derecha";
                        }
                        else if (esFecha) {
                            html += "Centro";
                        }
                        else {
                            html += "Izquierda";
                            /*html += "Derecha";*/
                        }
                        html += "'";
                        if (ocultarId && j == 0) {
                            html += " style='display:none'";
                        }
                        if (listaLineas.length > 0 && matriz[i][j] && listaLineas[i] == "1") {
                            html += " style='border-top:solid;border-width:1px'";
                        }
                        html += ">";
                        if (esDecimal) html += matriz[i][j].toFixed(2);
                        else if (esFecha) html += mostrarFechaDMY(matriz[i][j]);
                        else html += matriz[i][j];
                        html += "</td>";
                    }
                    if (nBotones > 0) {
                        for (var j = 0; j < nBotones; j++) {
                            html += "<td>";
                            html += "<div ";
                            html += "class='Icono Centro BotonGrid NoImprimir ";
                            html += id;
                            html += "' title='";
                            html += botones[j].id;
                            html += "'/>";
                            html += "<i class='";
                            html += botones[j].icono;
                            html += "' data-id='";
                            html += botones[j].id;
                            html += "'></i>";
                            html += "</div>";
                            html += "</td>";
                        }
                    }
                    if (tieneNuevoEditar) {
                        //html += "<td class='Centro'>";
                        //html += "<img src='";
                        //html += hdfRaiz.value;
                        //html += "Images/Editar.png' class='Icono Centro Editar NoImprimir ";
                        //html += id;
                        //html += "' title='Editar'/>";
                        //html += "</td>";

                        html += "<td class='Centro'>";
                        html += "<div ";
                        html += "class='Icono Centro Editar NoImprimir ";
                        html += id;
                        html += "' title='Editar'/>";
                        html += "<i class='fa-solid fa-pen-to-square'></i>";
                        /*html += "<i class='fa-solid fa-pencil'></i>";*/
                        html += "</div>";
                        html += "</td>";
                    }
                    if (tieneDetalle) {
                        //html += "<td class='Centro'>";
                        //html += "<img src='";
                        //html += hdfRaiz.value;
                        //html += "Images/Detalles.png' class='Icono Centro Detalle NoImprimir ";
                        //html += id;
                        //html += "' title='Ver Detalle'/>";
                        //html += "</td>";

                        html += "<td class='Centro'>";
                        html += "<div ";
                        html += "class='Icono Centro Detalle NoImprimir ";
                        html += id;
                        html += "' title='Ver Detalle'/>";
                        /*html += "<i class='fa-solid fa-magnifying-glass'></i>";*/
                        html += "<i class='fa-solid fa-magnifying-glass-chart'></i>";
                        html += "</div>";
                        html += "</td>";
                    }
                    if (tieneEliminar) {
                        //html += "<td class='Centro'>";
                        //html += "<img src='";
                        //html += hdfRaiz.value;
                        //html += "Images/Eliminar.png' class='Icono Centro Eliminar NoImprimir ";
                        //html += id;
                        //html += "'/>";
                        //html += "</td>";

                        html += "<td class='Centro'>";
                        html += "<div ";
                        html += "class='Icono Centro Eliminar NoImprimir ";
                        html += id;
                        /*html += "'/>";*/
                        /* html += "' title='Eliminar'/>";*/
                        html += "' title='Anular'/>";
                        /*html += "<i class='fa-solid fa-trash'></i>";*/
                        html += "<i class='fa-solid fa-trash-can'></i>";
                        html += "</div>";
                        html += "</td>";
                    }
                    html += "</tr>";
                }
                else break;
            }
            var tbData = document.getElementById("tbData" + id);
            if (tbData != null) tbData.innerHTML = html;
            var spTotal = document.getElementById("spnTotal" + id);
            if (spTotal != null) spTotal.innerHTML = matriz.length;
            if (nBotones > 0) configurarBotones();
            if (subtotales.length > 0) {
                var nSubtotales = subtotales.length;
                var tipo;
                var esDecimal;
                for (var j = 0; j < nSubtotales; j++) {
                    var celdaSubtotal = document.getElementById("total" + id + subtotales[j]);
                    if (celdaSubtotal != null) {
                        tipo = tipos[subtotales[j]];
                        esDecimal = (tipo.indexOf("Decimal") > -1);
                        if (esDecimal) celdaSubtotal.innerText = totales[j].toFixed(2);
                        else celdaSubtotal.innerText = totales[j];
                    }
                }
            }
            configurarEventos();
            configurarPaginacion();
        }

        function mostrarFechaDMY(fecha) {
            var strFecha = "";
            var anio = fecha.getFullYear();
            var mes = fecha.getMonth() + 1;
            mes = (mes < 10 ? "0" + mes.toString() : mes.toString());
            var dia = fecha.getDate();
            dia = (dia < 10 ? "0" + dia.toString() : dia.toString());
            var hora = fecha.getHours();
            var ampm = "AM";
            if (hora > 12) {
                hora -= 12;
                ampm = "PM";
            }
            var min = fecha.getMinutes();
            var seg = fecha.getSeconds();
            if (hora == 0 && min == 0 && seg == 0) strFecha = dia + "/" + mes + "/" + anio;
            else strFecha = dia + "/" + mes + "/" + anio + " " + hora + ":" + min + ":" + seg + " " + ampm;
            return strFecha;
        }

        function configurarBotones() {
            var divs = document.getElementsByClassName("Icono Centro BotonGrid NoImprimir " + id);
            var nDivs = divs.length;
            for (var j = 0; j < nDivs; j++) {
                var btn = divs[j].firstChild;
                btn.onclick = function () {
                    var n = (tieneCheck ? 1 : 0);
                    var fila = this.parentNode.parentNode.parentNode;
                    var idRegistro = fila.childNodes[n].innerText;
                    var idBoton = this.getAttribute("data-id");
                    seleccionarBoton(id, idRegistro, idBoton, fila);
                }
            }
        }

        function configurarEventos() {
            var filas = document.getElementsByClassName("FilaDatos " + id);
            var nFilas = filas.length;
            for (var i = 0; i < nFilas; i++) {
                filas[i].onclick = function () {
                    var n = (tieneCheck ? 1 : 0);
                    var idRegistro = this.childNodes[n].innerText;
                    if (filaActual != null) {
                        filaActual.className = "FilaDatos " + id;
                    }
                    this.className = "FilaSeleccionada " + id;
                    filaActual = this;
                    seleccionarFila(id, idRegistro, this);
                }
            }

            var cabeceras = document.getElementsByClassName(id + " Cabecera");
            var nCabeceras = cabeceras.length;
            for (var j = 0; j < nCabeceras; j++) {
                if (cabeceras[j].className.indexOf("Texto") > -1) {
                    cabeceras[j].onkeyup = function (event) {
                        filtrarMatriz();
                    }
                }
                else {
                    cabeceras[j].onchange = function (event) {
                        filtrarMatriz();
                    }
                }
            }

            var btnBorrarFiltro = document.getElementById("btnBorrarFiltro" + id);
            if (btnBorrarFiltro != null) {
                btnBorrarFiltro.onclick = function () {
                    spnSimbolo.innerHTML = "";
                    var cabeceras = document.getElementsByClassName(id + " Cabecera");
                    var nCabeceras = cabeceras.length;
                    for (var j = 0; j < nCabeceras; j++) {
                        cabeceras[j].value = "";
                    }
                    filtrarMatriz();
                }
            }

            var btnExportarTxt = document.getElementById("btnExportarTxt" + id);
            if (btnExportarTxt != null) {
                btnExportarTxt.onclick = function () {
                    var data = obtenerData("\r\n", ",");
                    FileSystem.download(data, id + ".txt");
                }
            }

            var btnExportarXlsx = document.getElementById("btnExportarXlsx" + id);
            if (btnExportarXlsx != null) {
                btnExportarXlsx.onclick = function () {
                    var archivo = id + ".xlsx";
                    var data = obtenerData("¬", "|", true);
                    var frm = new FormData();
                    frm.append("Data", data);
                    Http.postDownload("Exportacion/Exportar?archivo=" + archivo, function (rpta) {
                        FileSystem.download(rpta, archivo);
                    }, frm);
                }
            }

            var btnExportarDocx = document.getElementById("btnExportarDocx" + id);
            if (btnExportarDocx != null) {
                btnExportarDocx.onclick = function () {
                    var archivo = id + ".docx";
                    var data = obtenerData("¬", "|", true);
                    var frm = new FormData();
                    frm.append("Data", data,);
                    Http.postDownload("Exportacion/Exportar?archivo=" + archivo, function (rpta) {
                        FileSystem.download(rpta, archivo);
                    }, frm);
                }
            }

            var btnExportarPdf = document.getElementById("btnExportarPdf" + id);
            if (btnExportarPdf != null) {
                btnExportarPdf.onclick = function () {
                    var archivo = id + ".pdf";
                    var data = obtenerData("¬", "|", true);
                    var frm = new FormData();
                    frm.append("Data", data);
                    Http.postDownload("Exportacion/Exportar?archivo=" + archivo, function (rpta) {
                        FileSystem.download(rpta, archivo);
                    }, frm);
                }
            }

            var btnImprimir = document.getElementById("btnImprimir" + id);
            if (btnImprimir != null) {
                btnImprimir.onclick = function () {
                    var html = "";
                    var nRegistros = matriz.length;
                    var cabeceras = lista[0].split("|");
                    var nCabeceras = cabeceras.length;
                    var anchos = lista[1].split("|");
                    var htmlImg = "";
                    htmlImg += "<img src='data:image/png;base64,";
                    htmlImg += hdfLogo.value;
                    htmlImg += "' style='width:200px;height:40px' title='Logo Provias'/>";

                    html += "<table style='width:100%;font-size:10px'>";
                    html += "<thead>";

                    html += "<tr>";
                    html += "<th colspan='";
                    html += nCabeceras;
                    html += "'>";

                    html += "<table style='width:100%;'>";

                    html += "<tr>";

                    html += "<td style='width:80%'>";
                    html += tituloReporte[1];
                    html += "</td>";

                    html += "<td style='width:20%;text-align:right'>";
                    html += htmlImg;
                    html += "</td>";

                    html += "</tr>";

                    html += "</table>";

                    html += "</th>";
                    html += "</tr>";


                    html += "<tr>";
                    html += "<th colspan='";
                    html += nCabeceras;
                    html += "'>";

                    html += "<table style='width:100%'>";

                    html += "<tr>";

                    html += "<td style='width:30%'>";
                    html += tituloReporte[2];
                    html += "</td>";

                    html += "<td style='width:50%;text-align:center'>";
                    html += "<div style='font-size:14px;font-weight:bold'>";
                    html += tituloReporte[3];
                    html += "</div>";
                    html += "</td>";

                    html += "<td style='width:20%;text-align:right'>";
                    html += tituloReporte[4];
                    html += "</td>";

                    html += "</tr>";

                    html += "</table>";

                    html += "</th>";
                    html += "</tr>";

                    html += "<tr>";
                    html += "<td colspan='";
                    html += nCabeceras;
                    html += "'>&nbsp;</td>";
                    html += "</tr>";

                    html += "<tr>";
                    for (var j = 0; j < nCabeceras; j++) {
                        html += "<th style='width:";
                        html += anchos[j];
                        html += "px;background-color:lightgray;border-top:solid;border-bottom:solid;border-width:1'>";
                        html += cabeceras[j];
                        html += "</th>";
                    }
                    html += "</tr>";
                    html += "</thead>";
                    html += "<tbody>";
                    var esFecha = false;
                    var esDecimal = false;
                    var esNumero = false;
                    for (var i = 0; i < nRegistros; i++) {
                        html += "<tr";
                        if (listaBold.length > 0 && listaBold[i] == "1") {
                            html += " style='font-weight:bold'";
                        }
                        html += ">";
                        for (var j = 0; j < nCabeceras; j++) {
                            esFecha = (tipos[j].indexOf("DateTime") > -1);
                            esDecimal = (tipos[j].indexOf("Decimal") > -1);
                            esNumero = (tipos[j].indexOf("Int") > -1 || esDecimal);
                            html += "<td style='";
                            if (esNumero) {
                                html += "text-align:right;";
                            }
                            if (listaLineas.length > 0 && matriz[i][j] && listaLineas[i] == "1") {
                                html += "border-top:solid;border-width:1px";
                            }
                            html += "'>";
                            if (esFecha) html += mostrarFechaDMY(matriz[i][j]);
                            else {
                                if (esDecimal) html += numberWithCommas(matriz[i][j].toFixed(2));
                                else html += matriz[i][j];
                            }
                            html += "</td>";
                        }
                        html += "</tr>";
                    }
                    if (subtotales.length > 0) {
                        html += "<tr>";
                        var nSubtotales = subtotales.length;
                        var tipo;
                        var esDecimal;
                        var c = 0;
                        for (var j = 0; j < nCabeceras; j++) {
                            html += "<td style='text-align:right;font-weight:bold;";
                            if (subtotales.indexOf(j) > -1) {
                                html += "border-top:double'>";
                                tipo = tipos[j];
                                esDecimal = (tipo.indexOf("Decimal") > -1);
                                if (esDecimal) html += numberWithCommas(totales[c].toFixed(2));
                                else html += totales[c];
                                c++;
                            }
                            else html += "'>";
                            html += "</td>";
                        }
                        html += "</tr>";
                    }
                    html += "</tbody>";
                    html += "</table>";
                    Impresion.imprimirTabla(html, tituloReporte[0]);
                }
            }

            var btnNuevo = document.getElementById("btnNuevo" + id);
            if (btnNuevo != null) {
                btnNuevo.onclick = function () {
                    nuevoRegistro(id);
                }
            }

            var btnsEditar = document.getElementsByClassName("Icono Centro Editar " + id);
            if (btnsEditar != null) {
                var nBtnsEditar = btnsEditar.length;
                for (var j = 0; j < nBtnsEditar; j++) {
                    btnsEditar[j].onclick = function () {
                        var fila = this.parentNode.parentNode;
                        var n = 0;
                        if (tieneCheck) n = 1;
                        var cod = fila.childNodes[n].innerText;
                        editarRegistro(id, cod, this);
                    }
                }
            }

            var btnsDetalles = document.getElementsByClassName("Icono Centro Detalle " + id);
            if (btnsDetalles != null) {
                var nBtnsDetalles = btnsDetalles.length;
                for (var j = 0; j < nBtnsDetalles; j++) {
                    btnsDetalles[j].onclick = function () {
                        var fila = this.parentNode.parentNode;
                        var n = 0;
                        if (tieneCheck) n = 1;
                        var cod = fila.childNodes[n].innerText;
                        VerDetalles(id, cod, fila);
                    }
                }
            }

            var btnsEliminar = document.getElementsByClassName("Icono Centro Eliminar " + id);
            if (btnsEliminar != null) {
                var nBtnsEliminar = btnsEliminar.length;
                for (var j = 0; j < nBtnsEliminar; j++) {
                    btnsEliminar[j].onclick = function () {
                        var fila = this.parentNode.parentNode;
                        var n = 0;
                        if (tieneCheck) n = 1;
                        var cod = fila.childNodes[n].innerText;
                        eliminarRegistro(id, cod, fila);
                    }
                }
            }

            if (tieneCheck) {
                var checks = document.getElementsByClassName("Check " + id);
                var nChecks = checks.length;
                var fila;
                var seleccionado;
                var esNumero = (tipos[0].indexOf("Int") > -1 || tipos[0].indexOf("Decimal") > -1);
                var pos;
                for (var i = 0; i < nChecks; i++) {
                    checks[i].onchange = function () {
                        seleccionado = this.checked;
                        fila = this.parentNode.parentNode;
                        cod = fila.childNodes[1].innerText;
                        if (esNumero) cod = +cod;
                        if (seleccionado) {
                            idsChecks.push(cod);
                            filasChecks.push(buscarCodigo(cod));
                        }
                        else {
                            pos = idsChecks.indexOf(cod);
                            if (pos > -1) {
                                idsChecks.splice(pos, 1);
                                filasChecks.splice(pos, 1);
                            }
                        }
                    }
                }

                var chkCabecera = document.getElementById("chkCabecera " + id);
                if (chkCabecera != null) {
                    chkCabecera.onchange = function () {
                        var seleccionado = this.checked;
                        if (!seleccionado) {
                            idsChecks = [];
                            filasChecks = [];
                        }
                        var fila;
                        var cod;
                        var esNumero = (tipos[0].indexOf("Int") > -1 || tipos[0].indexOf("Decimal") > -1);
                        for (var i = 0; i < nChecks; i++) {
                            checks[i].checked = seleccionado;
                            if (seleccionado) {
                                fila = checks[i].parentNode.parentNode;
                                cod = fila.childNodes[1].innerText;
                                if (esNumero) cod = +cod;
                                idsChecks.push(cod);
                                filasChecks.push(buscarCodigo(cod));
                            }
                        }
                    }
                }
            }
        }

        function obtenerData(sepRegistros, sepCampos, tieneCabeceras) {
            var data = "";
            tieneCabeceras = (tieneCabeceras == null ? false : tieneCabeceras);
            var cabeceras = lista[0].split("|");
            var nCabeceras = cabeceras.length;
            var anchos = lista[1].split("|");
            data += cabeceras.join(sepCampos);
            data += sepRegistros;
            if (tieneCabeceras) {
                data += anchos.join(sepCampos);
                data += sepRegistros;
                data += tipos.join(sepCampos);
                data += sepRegistros;
            }
            var nRegistros = matriz.length;
            for (var i = 0; i < nRegistros; i++) {
                //data += matriz[i].join(sepCampos);
                for (var j = 0; j < nCabeceras; j++) {
                    esFecha = (tipos[j].indexOf("DateTime") > -1);
                    if (esFecha) data += mostrarFechaDMY(matriz[i][j]);
                    else data += matriz[i][j];
                    if (j < nCabeceras - 1) data += sepCampos;
                }
                if (i < nRegistros - 1) data += sepRegistros;
            }
            return data;
        }

        function configurarOrden() {
            if (tieneOrden) {
                var enlaces = document.getElementsByClassName("Enlace " + id);
                var nEnlaces = enlaces.length;
                for (var j = 0; j < nEnlaces; j++) {
                    enlaces[j].onclick = function () {
                        ordenarColumna(this);
                    }
                }
            }
        }

        var spnSimbolo = "";
        function ordenarColumna(span) {
            //ocultar la grilla de CONCEPTOS cuando haya ordenacion en la GRILLA PRINCIPAL
            var modulo = span.className;
            if (modulo == "Enlace Liquidacion") {
                document.getElementById("divLiqConcepto").innerHTML = "";
            } else if (modulo == "Enlace LiquidacionCOA") {
                document.getElementById("divRegistroCompras").innerHTML = "";
                //document.getElementById("subTituloComprobantes").innerHTML = "";
                document.getElementById("subTituloComprobantes").style.display = "none";
            } else if (modulo == "Enlace LiquidacionRV") {
                document.getElementById("divRendicionViaticos").innerHTML = "";
            } else if (modulo == "Enlace HojaTrabajo") {
                document.getElementById("divPresupuesto").innerHTML = "";
                document.getElementById("subTituloPresupuesto").style.display = "none";
            } else if (modulo == "Enlace LiquidacionDetracciones") {
                document.getElementById("divDocumentos").innerHTML = "";
            } else if (modulo == "Enlace Asignaciones") {
                document.getElementById("subTituloPresupuesto").style.display = "none";
                document.getElementById("divPresupuesto").innerHTML = "";
                document.getElementById("subTituloItinerario").style.display = "none";
                document.getElementById("divItinerario").innerHTML = "";
            }

            var orden = span.getAttribute("data-orden");
            colOrden = orden * 1;
            var spnSimbolo = span.nextSibling.nextSibling;
            var simbolo = spnSimbolo.innerHTML;
            borrarSimbolosOrdenacion();
            if (simbolo == "") {
                tipoOrden = 0;
                spnSimbolo.innerHTML = "▲";
                matriz.sort(ordenarMatriz);
            }
            else {
                if (simbolo == "▲") {
                    tipoOrden = 1;
                    spnSimbolo.innerHTML = "▼";
                }
                else {
                    tipoOrden = 0;
                    spnSimbolo.innerHTML = "▲";
                }
                matriz.reverse();
            }
            mostrarMatriz();
        }

        function borrarSimbolosOrdenacion() {
            var enlaces = document.getElementsByClassName("Enlace " + id);
            var nEnlaces = enlaces.length;
            for (var j = 0; j < nEnlaces; j++) {
                enlaces[j].nextSibling.nextSibling.innerHTML = "";
            }
        }

        function configurarPaginacion() {
            var nRegistros = matriz.length;
            var totalPaginas = Math.floor(nRegistros / registrosPagina);
            if (nRegistros % registrosPagina > 0) totalPaginas++;
            var html = "";
            if (totalPaginas > 1) {
                var totalRegistros = matriz.length;
                var registrosBloque = registrosPagina * paginasBloque;
                var totalBloques = Math.floor(totalRegistros / registrosBloque);
                if (totalRegistros % registrosBloque > 0) totalBloques++;
                if (indiceBloque > 0) {
                    html += "<button class='Pag ";
                    html += id;
                    html += " Pagina' data-pag='-1'>";
                    /* html += "<<";*/
                    html += "<i class='fa-solid fa-backward-fast'></i>";
                    html += "</button>";
                    html += "<button class='Pag ";
                    html += id;
                    html += " Pagina' data-pag='-2'>";
                    /*html += "<";*/
                    html += "<i class='fa-solid fa-backward-step'></i>";
                    html += "</button>";
                }
                var inicio = indiceBloque * paginasBloque;
                var fin = inicio + paginasBloque;
                for (var j = inicio; j < fin; j++) {
                    if (j < totalPaginas) {
                        html += "<button class='Pag ";
                        html += id;
                        html += " ";
                        if (indicePagina == j) html += "PaginaSeleccionada";
                        else html += "Pagina";
                        html += "' data-pag='";
                        html += j;
                        /*html += "'>";*/
                        html += "'<i class='fa-solid fa-forward-step'></i>";
                        html += (j + 1);
                        html += "</button>";
                    }
                    else break;
                }
                if (indiceBloque < (totalBloques - 1)) {
                    html += "<button class='Pag ";
                    html += id;
                    html += " Pagina' data-pag='-3'>";
                    /*html += ">";*/
                    html += "<i class='fa-solid fa-forward-step'></i>";
                    html += "</button>";
                    html += "<button class='Pag ";
                    html += id;
                    html += " Pagina' data-pag='-4'>";
                    /*html += ">>";*/
                    html += "<i class='fa-solid fa-forward-fast'></i>";
                    html += "</button>";
                }
                html += "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
                html += "<select id='cboPagina";
                html += id;
                html += "'>";
                /*html += "'<i class='fa-solid fa-forward-step'></i>";*/
                for (var j = 0; j < totalPaginas; j++) {
                    html += "<option value='";
                    html += j;
                    html += "'";
                    if (indicePagina == j) html += " selected";
                    html += ">";
                    /*html += "<i class='fa-solid fa-forward-step'></i>";*/
                    html += (j + 1);
                    html += "</option>";
                }
                html += "</select>";
            }
            var tdPagina = document.getElementById("tdPagina" + id);
            if (tdPagina != null) {
                tdPagina.innerHTML = html;

                //Limpiar la grilla de CONCEPTOS
                if (id == "Liquidacion") {
                    document.getElementById("divLiqConcepto").innerHTML = "";
                } else if (id == "LiquidacionCOA") {
                    document.getElementById("subTituloComprobantes").style.display = "none";
                    document.getElementById("divRegistroCompras").innerHTML = "";
                } else if (id == "LiquidacionRV") {
                    document.getElementById("subTituloComprobantes").style.display = "none";
                    document.getElementById("divRendicionViaticos").innerHTML = "";
                } else if (id == "HojaTrabajo") {
                    document.getElementById("subTituloPresupuesto").style.display = "none";
                    document.getElementById("divPresupuesto").innerHTML = "";
                } else if (id == "LiquidacionDetracciones") {
                    document.getElementById("divDocumentos").innerHTML = "";
                } else if (id == "Asignaciones") {
                    document.getElementById("subTituloPresupuesto").style.display = "none";
                    document.getElementById("divPresupuesto").innerHTML = "";

                    document.getElementById("subTituloItinerario").style.display = "none";
                    document.getElementById("divItinerario").innerHTML = "";
                }
                configurarEventosPagina();
            }
        }

        function configurarEventosPagina() {
            var paginas = document.getElementsByClassName("Pag " + id);
            var nPaginas = paginas.length;
            for (var j = 0; j < nPaginas; j++) {
                paginas[j].onclick = function () {
                    paginar(+this.getAttribute("data-pag"));
                }
            }

            var cboPagina = document.getElementById("cboPagina" + id);
            if (cboPagina != null) {
                cboPagina.onchange = function () {
                    paginar(this.value);
                }
            }
        }

        function paginar(indice) {
            if (indice > -1) {
                indicePagina = indice;
                indiceBloque = Math.floor(indicePagina / paginasBloque);
            }
            else {
                var totalRegistros = matriz.length;
                var registrosBloque = registrosPagina * paginasBloque;
                var totalBloques = Math.floor(totalRegistros / registrosBloque);
                if (totalRegistros % registrosBloque > 0) totalBloques++;
                switch (indice) {
                    case -1: //Primer Bloque
                        indiceBloque = 0;
                        indicePagina = 0;
                        break;
                    case -2: //Bloque Anterior
                        indiceBloque--;
                        indicePagina = indiceBloque * paginasBloque;
                        break;
                    case -3: //Bloque Siguiente
                        indiceBloque++;
                        indicePagina = indiceBloque * paginasBloque;
                        break;
                    case -4: //Ultimo Bloque
                        indiceBloque = (totalBloques - 1);
                        indicePagina = indiceBloque * paginasBloque;
                        break;
                }
            }
            mostrarMatriz();
        }

        this.ObtenerMatriz = function () {
            return matriz;
        }

        this.ObtenerCheckIds = function () {
            var esNumero = (tipos[0].indexOf("Int") > -1 || tipos[0].indexOf("Decimal") > -1);
            if (esNumero) idsChecks.sort(ordenarVector);
            else idsChecks.sort();
            return idsChecks;
        }

        this.ObtenerCheckFilas = function () {
            var esNumero = (tipos[0].indexOf("Int") > -1 || tipos[0].indexOf("Decimal") > -1);
            if (esNumero) filasChecks.sort(ordenarMatrizAscCod);
            else filasChecks.sort();
            var data = [];
            var nFilasChecks = filasChecks.length;
            for (var i = 0; i < nFilasChecks; i++) {
                data.push(filasChecks[i].join("|"));
            }
            return data.join("¬");
        }

        function ordenarVector(x, y) {
            return (x > y ? 1 : -1);
        }

        function ordenarMatrizAscCod(x, y) {
            var idX = x[0];
            var idY = y[0];
            return (idX > idY ? 1 : -1);
        }

        function ordenarMatriz(x, y) {
            var rpta = 0;
            var idX = x[colOrden];
            var idY = y[colOrden];
            if (tipoOrden == 0) rpta = (idX > idY ? 1 : -1);
            else rpta = (idX < idY ? 1 : -1);
            return rpta;
        }

        function buscarCodigo(id) {
            var fila = [];
            var nRegistros = matriz.length;
            if (nRegistros > 0) {
                var nCampos = matriz[0].length;
                for (var i = 0; i < nRegistros; i++) {
                    if (matriz[i][0] == id) {
                        for (var j = 0; j < nCampos; j++) {
                            fila.push(matriz[i][j])
                        }
                        break;
                    }
                }
            }
            return fila;
        }
    }

    GUI.Combo = function (cbo, lista, primerItem) {
        var html = "";
        if (primerItem != null) {
            html += "<option value=''>";
            html += primerItem;
            html += "</option>";
        }
        var nRegistros = lista.length;
        var campos = [];
        for (var i = 0; i < nRegistros; i++) {
            campos = lista[i].split("|");
            html += "<option value='";
            html += campos[0];
            html += "'>";
            html += campos[1];
            html += "</option>";
        }
        cbo.innerHTML = html;
    }

    GUI.ComboUnaCol = function (cbo, lista, primerItem) {
        var html = "";
        if (primerItem != null) {
            html += "<option value=''>";
            html += primerItem;
            html += "</option>";
        }
        var nRegistros = lista.length;
        for (var i = 0; i < nRegistros; i++) {
            html += "<option value='";
            html += i;
            html += "'>";
            html += lista[i];
            html += "</option>";
        }
        cbo.innerHTML = html;
    }

    GUI.TreeViewCheck = function (lista, divMenu) {
        var listaGrupoCapas = {};
        var idGrupoPadre = "";
        nregistros = lista.length;
        var campos = [];
        var html = "<ul id='ulMenu' style='cursor:pointer'>";
        for (var i = 0; i < nregistros; i++) {
            campos = lista[i].split("|");
            if (campos[2] == "0") {
                idGrupoPadre = campos[0];
                listaGrupoCapas[idGrupoPadre] = campos[1];
                window["Grupo_" + idGrupoPadre] = {};

                html += "<li>";
                html += "<input type='checkbox' class='chk' data-id='";
                html += campos[0];
                html += "'>";
                html += "<span class='caret'>";
                html += campos[1];
                html += "</span>";
                html += crearSubmenu(campos[0]);
                html += "</li>";
            }
        }
        html += "</ul>";
        divMenu.innerHTML = html;
        configurarMenus();

        function crearSubmenu(idPadre) {
            var html = "";
            var c = 0;
            for (var i = 0; i < nregistros; i++) {
                campos = lista[i].split("|");
                if (campos[2] == idPadre) {
                    if (campos[3] == "1") {
                        var clave = campos[0];
                        var obj = { "nombre": campos[1], "tipo": campos[4] };
                        window["Grupo_" + idGrupoPadre][clave] = obj;
                    }

                    html += "<li>";
                    html += "<input type='checkbox' class='chk' id='";
                    html += campos[0];
                    html += "' data-nivel='";
                    html += campos[3];
                    html += "' data-tipo='";
                    html += campos[4];
                    html += "' data-srv='";
                    html += campos[5];
                    html += "'>";
                    html += "<label for='";
                    html += (campos[3] == "1"? campos[0] : "");
                    html += "' class='";
                    html += (campos[3] == "1" ? "puntero" : "caret caret-down");
                    html += "'>";
                    html += campos[1];
                    html += "</label>";
                    html += crearSubmenu(campos[0]);
                    html += "</li>";
                    c = c + 1;
                }
            }
            if (c > 0) html = "<ul class='nested active'>" + html + "</ul>";
            return html;
        }

        function configurarMenus() {
            //Expandir y Colapsar usnado el Estilo
            var toggler = document.getElementsByClassName("caret");
            for (var i = 0; i < toggler.length; i++) {
                toggler[i].addEventListener("click", function () {
                    this.classList.toggle("caret-down");
                    var padre = this.parentElement.querySelector(".nested");
                    if (padre != null) padre.classList.toggle("active");
                });
            }
            //Marcar y Desmarcar los Checks
            var checks = document.getElementsByClassName("chk");
            for (var i = 0; i < checks.length; i++) {
                checks[i].addEventListener("click", function () {
                    marcarCheck(this.checked, this);
                });
            }
        }

        this.ObtenerListaGrupoCapas = function () {
            return listaGrupoCapas;
        }

        this.ObtenerListaChecks = function () {
            var listaChecks = {};
            var chks = document.getElementsByClassName("chk");
            var nChks = chks.length;
            var chk, nivel, tipo, srv;
            var obj = {};
            for (var i = 0; i < nChks; i++) {
                chk = chks[i];
                nivel = chk.getAttribute("data-nivel");
                tipo = chk.getAttribute("data-tipo");
                srv = chk.getAttribute("data-srv");
                if (chk.checked && nivel == "1") {
                    obj = { "nombre": chk.nextSibling.innerText, "tipo": tipo, "srv": srv };
                    listaChecks[chk.id]= obj;
                }
            }
            return listaChecks;
        }
    }
    return GUI;
})();

var Validacion = (function () {
    function Validacion() {
    }
    Validacion.ValidarRequeridos = function (claseReq, span) {
        if (claseReq == null) claseReq = "R";
        if (span == null) span = spnMensaje
        var controles = document.getElementsByClassName(claseReq);
        var nControles = controles.length;
        var c = 0;
        for (var i = 0; i < nControles; i++) {
            if (controles[i].value == "") {
                /*controles[i].style.borderColor = "red";*/
                /*controles[i].style.boxShadow = "1px 1px 1px 2px #E73546, 5px 5px 15px rgba(0,0,0,0.35)";*/
                controles[i].style.boxShadow = "0px 0px 5px 1.5px #Bc061b, 1px 1px 1px rgba(0,0,0,0.35)";
                controles[i].style.outline = "none";
                c++;
            }
            else {
                /*controles[i].style.borderColor = "";*/
                /*controles[i].style.boxShadow = "1px 1px 1px 2px #079115, 1px 1px 1px rgba(0,0,0,0.35)";*/
                controles[i].style.boxShadow = "0px 0px 5px 1.5px #079115, 1px 1px 1px rgba(0,0,0,0.35)";
                controles[i].style.outline = "none";
            }
        }
        if (c > 0) span.innerHTML = "Los campos en Borde Rojo son Requeridos";
        else span.innerHTML = "";
        return (c == 0);
    }
    Validacion.ValidarNumeros = function (claseNum, span) {
        if (claseNum == null) claseNum = "N";
        if (span == null) span = spnMensaje
        var controles = document.getElementsByClassName(claseNum);
        var nControles = controles.length;
        var c = 0;
        for (var i = 0; i < nControles; i++) {
            if (isNaN(controles[i].value)) {
                controles[i].style.borderColor = "blue";
                c++;
            }
            else {
                controles[i].style.borderColor = "";
            }
        }
        if (c > 0) span.innerHTML = "Los campos en Borde Azul deben ser Números";
        else span.innerHTML = "";
        return (c == 0);
    }
    Validacion.ValidarNumerosEnLinea = function (claseNum) {
        if (claseNum == null) claseNum = "N";
        var controles = document.getElementsByClassName(claseNum);
        var nControles = controles.length;
        for (var i = 0; i < nControles; i++) {
            controles[i].onkeyup = function (event) {
                var keycode = ('which' in event ? event.which : event.keycode);
                var esValido = ((keycode > 47 && keycode < 58) || (keycode > 95 && keycode < 106) || keycode == 8 || keycode == 37 || keycode == 39 || keycode == 110 || keycode == 188 || keycode == 190);
                if (!esValido) this.value = this.value.removeCharAt(this.selectionStart);
            }
            controles[i].onpaste = function (event) {
                event.preventDefault();
            }
        }
    }
    Validacion.ValidarNumerosNegativoEnLinea = function (claseNum) {
        if (claseNum == null) claseNum = "NN";
        var controles = document.getElementsByClassName(claseNum);
        var nControles = controles.length;
        for (var i = 0; i < nControles; i++) {
            controles[i].onkeyup = function (event) {
                var keycode = ('which' in event ? event.which : event.keycode);
                //console.log(keycode);
                var esValido = ((keycode > 47 && keycode < 58) || (keycode > 95 && keycode < 106) || keycode == 8 || keycode == 37 || keycode == 39 || keycode == 109 || keycode == 110 || keycode == 189 || keycode == 190 || keycode == 219);
                esValido = esValido && contarCaracter(".", this.value) < 2 && contarCaracter("-", this.value) < 2;
                if (!esValido) this.value = this.value.removeCharAt(this.selectionStart);
            }
            controles[i].onpaste = function (event) {
                event.preventDefault();
            }
            controles[i].onblur = function (event) {
                var esValido = contarCaracter(".", this.value) < 2 && contarCaracter("-", this.value) < 2;
                if (!esValido) {
                    this.value = "";
                    this.focus();
                }
            }
        }
    }
    Validacion.ValidarDatos = function (claseReq, claseNum, span) {
        var valido = Validacion.ValidarRequeridos(claseReq, span);
        if (valido) {
            valido = Validacion.ValidarNumeros(claseNum, span);
        }
        return valido;
    }
    Validacion.ValidarIntervalo = function (numero, maximo, minimo) {
        return (numero <= maximo && numero >= minimo);
    }


    String.prototype.removeCharAt = function (i) {
        var tmp = this.split('');
        tmp.splice(i - 1, 1);
        return tmp.join('');
    }
    function contarCaracter(caracter, palabra) {
        var nCaracteres = 0;
        var nPalabras = palabra.length;
        for (var i = 0; i < nPalabras; i++) {
            if (palabra.substr(i,1)==caracter) {
                nCaracteres++;
            }
        }
        return nCaracteres;
    }
    
    return Validacion;
})();

var FileSystem = (function () {
    function FileSystem() {
    }
    FileSystem.getMime = function (archivo) {
        var mime = "";
        var campos = archivo.split(".");
        var extension = campos[campos.length - 1].toLowerCase();
        switch (extension) {
            case "txt":
                mime = "text/plain";
                break;
            case "csv":
                mime = "text/csv";
                break;
            case "json":
                mime = "application/json";
                break;
            case "xlsx":
                mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
                break;
            case "docx":
                mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
                break;
            case "pdf":
                mime = "application/pdf";
                break;
            default:
                mime = "application/octet-stream";
                break;
        }
        return mime;
    }
    FileSystem.download = function (data, archivo) {
        var mime = FileSystem.getMime(archivo);
        var blob = new Blob([data], { "type": mime });
        var link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = archivo;
        link.click();
    }
    return FileSystem;
})();

var Alerta = (function () {
    function Alerta() {
    }
    Alerta.Mensaje = function (div, titulo, mensaje, id, tieneCancelar) {
        tieneCancelar = (tieneCancelar == null ? true : tieneCancelar);
        var html = "";
        html += "<div id='Overlay' class='Overlay'></div>";
        html += "<div id='CustomAlert' class='CustomAlert'>";
        html += "<span class='CloseButton'><i class='fa - solid fa - rectangle - xmark' id='IconAlert'></i></span>";
        html += "<div id='MensajeAlertHeader'>";
        html += titulo;
        html += "</div>";
        html += "<div id='MensajeAlertBody'>";
        html += mensaje;
        html += "</div>";
        html += "<div class='CustonButton'>";
        html += "<button class='accept' id='btnAceptarAlerta'>Aceptar</button>";
        if (tieneCancelar) html += "<button class='cancel' id='btnCancelarAlerta'>Cancelar</button>";
        html += "</div>";
        html += "</div>";
        div.innerHTML = html;

        configurarAlertas();
        mostrarAlerta();
        function mostrarAlerta() {
            var overlay = document.getElementById("Overlay");
            var alerta = document.getElementById("CustomAlert");
            overlay.style.display = "block";
            alerta.classList.add("show");
        }

        function cerrarAlerta() {
            var overlay = document.getElementById("Overlay");
            var alerta = document.getElementById("CustomAlert");
            overlay.style.display = "none";
            alerta.classList.remove("show");
        }

        function configurarAlertas() {
            var btnAceptar = document.getElementById("btnAceptarAlerta");
            btnAceptar.onclick = function () {
                cerrarAlerta();
                aceptarAlerta(id);
            }

            var btnCancelar = document.getElementById("btnCancelarAlerta");
            if (btnCancelar != null) {
                btnCancelar.onclick = function () {
                    cerrarAlerta();
                }
            }
        }
    }
    return Alerta;
})();

var ValidaFecha = (function () {
    function ValidaFecha() {
    }
    ValidaFecha.Validacion = function (fecha, minAnio, maxAnio) {
        const date = new Date(fecha);
        const year = date.getFullYear();
        const fechaValida = !isNaN(date.getTime()) && fecha === date.toISOString().split('T')[0];
        const anioValido = year >= minAnio && year <= maxAnio;
        return fechaValida && anioValido;
    }
    return ValidaFecha;
})();