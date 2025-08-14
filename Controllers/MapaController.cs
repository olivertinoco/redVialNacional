using System;
using System.IO;
using io = System.IO;
using System.Web.Mvc;
using General.Librerias.AccesoDatos;
using System.Net;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Configuration;
using System.IO.Compression;
using System.Security.AccessControl;
using System.Diagnostics;
using General.Librerias.CodigoUsuario;
using System.Data;
using System.Text;
using System.DirectoryServices.AccountManagement;

namespace ProyectoRedVialNac.Controllers
{
    public class MapaController : Controller
    {
        public ActionResult Inicio()
        {
            return View();
        }

        public string listarCoordenadasGrupoMenu(string idGrupo)
        {
            string rpta = "";
            daSQL odaSQL = new daSQL("conecc");
            rpta = odaSQL.EjecutarComando("dbo.paMapIntGetLayerRedVial", "@pvcdata", idGrupo);
            return rpta;
        }

        public string listarCoordenadasGrupo(string idGrupo)
        {
            string rpta = "";
            daSQL odaSQL = new daSQL("conecc");
            rpta = odaSQL.EjecutarComando("dbo.paMapIntGetLayerRedVial", "@pvcdata", idGrupo);
            return rpta;
        }

        public string listarDatosCapasVial(string dato)
        {
            string rpta = "";
            string nro = dato.Split('|')[0];
            daSQL odaSQL = new daSQL("conecc");

            if (Int32.Parse(nro) > 74)
            {
                rpta = odaSQL.EjecutarComando("dbo.paMapIntMostrarPopupPacris", "@pvcdata", dato);
            }
            else
            {
                rpta = odaSQL.EjecutarComando("dbo.paMapIntExtraeInfoCapasPopup", "@pvcdata", dato);
            }
            //if (!String.IsNullOrEmpty(rpta))
            //{
            //    byte[] buffer = Encoding.Default.GetBytes(rpta);
            //    rpta = Encoding.UTF8.GetString(buffer);
            //}
            return rpta;
        }

        public string listarCoordenadasAyuda(string idGrupo)
        {
            string rpta = "";
            daSQL odaSQL = new daSQL("conecc");
            rpta = odaSQL.EjecutarComando("dbo.paMapIntListarAyudasCapas", "@pvcdata", idGrupo);
            return rpta;
        }

        public string listarDatosPuenteBasico(string idPuente)
        {
            string rpta = "";
            string nro = idPuente.Split('|')[0];
            daSQL odaSQL = new daSQL("conecc");
            if (Int32.Parse(nro) > 74)
            {
                rpta = odaSQL.EjecutarComando("dbo.paMapIntMostrarPopupPacris", "@pvcdata", idPuente);
            }
            else
            {
                rpta = odaSQL.EjecutarComando("dbo.paMapIntGetLayerRedVial", "@pvcdata", idPuente);
                string codPte = rpta.Split('|')[6];
                if (codPte != "")
                {
                    try
                    {
                        string rutaImagenPuenteBasico = ConfigurationManager.AppSettings["RutaImagenPuenteBasico"];
                        string archivoImagen = Path.Combine(rutaImagenPuenteBasico, codPte + "_thumbnail" + ".jpg");
                        if (io.File.Exists(archivoImagen))
                        {
                            byte[] buffer = io.File.ReadAllBytes(archivoImagen);
                            rpta += Convert.ToBase64String(buffer);
                        }
                    }
                    catch (Exception ex)
                    {
                        beLog obeLog = new beLog();
                        obeLog.MensajeError = ex.Message;
                        obeLog.DetalleError = ex.StackTrace;
                        Log.Grabar(obeLog);
                    }
                }
            }
            return rpta;
        }

        public FileResult getFotoGrandePuenteBasico(string idFoto)
        {
            FileResult rpta = null;
            try
            {
                string rutaImagenPuenteBasico = ConfigurationManager.AppSettings["RutaImagenPuenteBasico"];
                string archivoImagen = Path.Combine(rutaImagenPuenteBasico, idFoto + ".jpg");
                if (io.File.Exists(archivoImagen))
                {
                    rpta = File(archivoImagen, "image/jpg");
                }
            }
            catch (Exception ex)
            {
                beLog obeLog = new beLog();
                obeLog.MensajeError = ex.Message;
                obeLog.DetalleError = ex.StackTrace;
                Log.Grabar(obeLog);
            }
            return rpta;
        }

        public async Task<string> SubirArchivo(string nombreArchivo, int viajeActual, string flgInicio = "0", string carpeta = "")
        {
            string rpta = "";
            try
            {
                if (Request.InputStream != null && Request.InputStream.Length > 0)
                {
                    long n = Request.InputStream.Length;
                    string rutaCarpeta = "";
                    if (flgInicio == "1")
                    {
                        carpeta = "CPT_" + Guid.NewGuid().ToString();
                        rutaCarpeta = ConfigurationManager.AppSettings["RutaProcesoGis"] + carpeta;
                        if (!Directory.Exists(rutaCarpeta)) Directory.CreateDirectory(rutaCarpeta);
                    }
                    else
                    {
                        rutaCarpeta = ConfigurationManager.AppSettings["RutaProcesoGis"] + carpeta;
                    }
                    string rutaArchivo = Path.Combine(rutaCarpeta, nombreArchivo);
                    if (viajeActual == 1)
                    {
                        if (io.File.Exists(rutaArchivo)) io.File.Delete(rutaArchivo);
                    }
                    Stream flujo = Request.InputStream;
                    byte[] buffer = new byte[n];
                    flujo.Read(buffer, 0, (int)n);
                    using (FileStream fs = new FileStream(rutaArchivo, FileMode.Append, FileAccess.Write, FileShare.Write))
                    {
                        await fs.WriteAsync(buffer, 0, (int)n);
                    }
                    rpta = carpeta;
                }
            }
            catch (Exception ex)
            {
                rpta = "Error - " + ex.Message;
                beLog obeLog = new beLog();
                obeLog.MensajeError = ex.Message;
                obeLog.DetalleError = ex.StackTrace;
                Log.Grabar(obeLog);
            }
            return rpta;
        }

        public async Task<FileResult> bajarArchivoZip(string carpeta, string idjob)
        {
            FileResult rpta = null;
            await Task.Run(() =>
            {
                try
                {
                    string rutaCarpeta = ConfigurationManager.AppSettings["RutaProcesoGis"] + carpeta;
                    string fileZipPath = ConfigurationManager.AppSettings["RutaProcesoGis"] + carpeta + "\\" + carpeta + ".zip";
                    string archivos = "";
                    if (idjob != "") archivos = String.Format("*_{0}_*", idjob);
                    else archivos = "*.*";
                    string[] files = io.Directory.GetFiles(rutaCarpeta, archivos);
                    byte[] buffer;
                    byte[] bufferZip;
                    using (MemoryStream ms = new MemoryStream())
                    {
                        using (var zipArchive = new ZipArchive(ms, ZipArchiveMode.Create, true))
                        {
                            foreach (var file in files)
                            {
                                var entry = zipArchive.CreateEntry(Path.GetFileName(file));
                                buffer = io.File.ReadAllBytes(file);
                                using (MemoryStream msFile = new MemoryStream(buffer))
                                {
                                    using (var entryStream = entry.Open())
                                    {
                                        msFile.CopyTo(entryStream);
                                    }
                                }

                            }
                        }
                        bufferZip = ms.ToArray();
                    }
                    if (bufferZip.Length > 0)
                    {
                        rpta = File(bufferZip, "application/zip");
                    }
                }
                catch (Exception ex)
                {
                    beLog obeLog = new beLog();
                    obeLog.MensajeError = ex.Message;
                    obeLog.DetalleError = ex.StackTrace;
                    Log.Grabar(obeLog);
                }
            });
            return rpta;
        }

        public async Task<FileResult> bajarArchivoZipShape(string carpeta, string idjob)
        {
            FileResult rpta = null;
            await Task.Run(() =>
            {
                try
                {
                    string rutaCarpeta = ConfigurationManager.AppSettings["RutaSHAPE"] + carpeta;
                    string fileZipPath = ConfigurationManager.AppSettings["RutaSHAPE"] + carpeta + "\\" + carpeta + ".zip";
                    string archivos = "";
                    if (idjob != "") archivos = String.Format("*_{0}_*", idjob);
                    else archivos = "*.*";
                    string[] files = io.Directory.GetFiles(rutaCarpeta, archivos);
                    byte[] buffer;
                    byte[] bufferZip;
                    using (MemoryStream ms = new MemoryStream())
                    {
                        using (var zipArchive = new ZipArchive(ms, ZipArchiveMode.Create, true))
                        {
                            foreach (var file in files)
                            {
                                var entry = zipArchive.CreateEntry(Path.GetFileName(file));
                                buffer = io.File.ReadAllBytes(file);
                                using (MemoryStream msFile = new MemoryStream(buffer))
                                {
                                    using (var entryStream = entry.Open())
                                    {
                                        msFile.CopyTo(entryStream);
                                    }
                                }

                            }
                        }
                        bufferZip = ms.ToArray();
                    }
                    if (bufferZip.Length > 0)
                    {
                        rpta = File(bufferZip, "application/zip");
                    }
                }
                catch (Exception ex)
                {
                    beLog obeLog = new beLog();
                    obeLog.MensajeError = ex.Message;
                    obeLog.DetalleError = ex.StackTrace;
                    Log.Grabar(obeLog);
                }
            });
            return rpta;
        }

        public async Task<string> eliminarCarpeta(string carpeta)
        {
            string rpta = "";
            await Task.Run(() =>
            {
                try
                {
                    string rutaCarpeta = ConfigurationManager.AppSettings["RutaProcesoGis"] + carpeta;
                    if (Directory.Exists(rutaCarpeta))
                    {
                        DirectoryInfo folder = new DirectoryInfo(rutaCarpeta);
                        folder.Delete(true);
                        rpta = "Se elimino la carpeta";
                    }

                }
                catch (Exception ex)
                {
                    rpta = "Error - " + ex.Message;
                    beLog obeLog = new beLog();
                    obeLog.MensajeError = ex.Message;
                    obeLog.DetalleError = ex.StackTrace;
                    Log.Grabar(obeLog);
                }
            });
            return rpta;
        }

        public async Task<string> eliminarCarpetaShape(string carpeta)
        {
            string rpta = "";
            await Task.Run(() =>
            {
                try
                {
                    string rutaCarpeta = ConfigurationManager.AppSettings["RutaSHAPE"] + carpeta;
                    if (Directory.Exists(rutaCarpeta))
                    {
                        DirectoryInfo folder = new DirectoryInfo(rutaCarpeta);
                        folder.Delete(true);
                        rpta = "Se elimino la carpeta";
                    }

                }
                catch (Exception ex)
                {
                    rpta = "Error - " + ex.Message;
                    beLog obeLog = new beLog();
                    obeLog.MensajeError = ex.Message;
                    obeLog.DetalleError = ex.StackTrace;
                    Log.Grabar(obeLog);
                }
            });
            return rpta;
        }

        public async Task<string> listarCapaServicio(string idGrupo)
        {
            string rpta = "";
            string urlServicio = "";
            switch (idGrupo)
            {
                case "10":
                    urlServicio = "";
                    break;
            }
            try
            {
                HttpClient cliente = new HttpClient();
                HttpResponseMessage rptaHttp = await cliente.GetAsync(urlServicio);
                if (rptaHttp != null && rptaHttp.StatusCode == HttpStatusCode.OK)
                {
                    rpta = await rptaHttp.Content.ReadAsStringAsync();
                }
            }
            catch (Exception ex)
            {
                beLog obeLog = new beLog();
                obeLog.MensajeError = ex.Message;
                obeLog.DetalleError = ex.StackTrace;
                Log.Grabar(obeLog);
            }
            return rpta;
        }

        public string listarVideoStreaming()
        {
            string rpta = "";
            daSQL odaSQL = new daSQL("conecc");
            rpta = odaSQL.EjecutarComando("dbo.paMapIntVideoStreamingListar");
            return rpta;
        }

        public async Task<FileResult> calcularGeometria()
        {
            FileResult rpta = null;
            try
            {
                string data = Request.Form["Data"];
                string parametro;
                string parametroFin;
                string tipoGeom;
                string formatoSalida = "";
                string carpeta = "";

                tipoGeom = data.Split('|')[0];
                carpeta = data.Split('|')[1];
                parametro = data.Split('|')[2];

                string rutaCarpeta = ConfigurationManager.AppSettings["RutaSHAPE"] + carpeta;
                string RutaGDAL = ConfigurationManager.AppSettings["RutaGDAL"];
                string cadenaConexion = ConfigurationManager.AppSettings["Conex"];

                parametroFin = "1" + parametro;
                string procedimiento = "dbo.paMapIntExportarShapes '" + parametroFin + "'";
                if (!Directory.Exists(rutaCarpeta)) Directory.CreateDirectory(rutaCarpeta);
                if (tipoGeom == "0")
                {
                    formatoSalida = "ESRI Shapefile";
                }
                else if (tipoGeom == "1")
                {
                    formatoSalida = "GPKG";
                    rutaCarpeta = Path.Combine(rutaCarpeta, "paquete.gpkg");
                }
                ProcessStartInfo ProcessInfo;
                Process Process;
                string comando = "pushd " + RutaGDAL + " & ogr2ogr -f \"" + formatoSalida + "\" \"" + rutaCarpeta + "\" -t_srs epsg:4326 -nln geometria_shape  \"" + cadenaConexion + "\" -sql \"" + procedimiento + "\" & popd";
                ProcessInfo = new ProcessStartInfo("cmd.exe", "/c " + comando);
                ProcessInfo.CreateNoWindow = false;
                ProcessInfo.UseShellExecute = false;
                ProcessInfo.RedirectStandardOutput = true;
                Process = new Process();
                Process.StartInfo = ProcessInfo;
                Process.Start();
                Thread.Sleep(12000);
                rpta = await bajarArchivoZipShape(carpeta, "");
            }
            catch (Exception ex)
            {
                beLog obeLog = new beLog();
                obeLog.MensajeError = ex.Message;
                obeLog.DetalleError = ex.StackTrace;
                Log.Grabar(obeLog);
            }
            return rpta;
        }
        public FileResult descargarExcel()
        {
            FileResult rpta = null;
            try
            {
                //string carpeta = "SHP_" + Guid.NewGuid().ToString();
                string data = "2" + Request.Form["Data"];
                daSQL odaSQL = new daSQL("conecc");

                string rptaSQL = odaSQL.EjecutarComando("dbo.paMapIntExportarShapes", "@pvcdata", data);
                //if (!String.IsNullOrEmpty(rptaSQL))
                //{
                //    byte[] buffer = Encoding.Default.GetBytes(rptaSQL);
                //    rptaSQL = Encoding.UTF8.GetString(buffer);
                //}
                if (!string.IsNullOrEmpty(rptaSQL))
                {
                    DataTable tabla = Cadena.ConvertirTabla(rptaSQL, '|', '~');
                    DataSet dst = new DataSet();
                    dst.Tables.Add(tabla.Copy());
                    ExcelMemory excel = new ExcelMemory();
                    byte[] buffer = excel.Exportar(new string[] { "Atributiba" }, dst);
                    if (buffer != null && buffer.Length > 0)
                    {
                        rpta = File(buffer, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
                    }
                }
            }
            catch (Exception ex)
            {
                beLog obeLog = new beLog();
                obeLog.MensajeError = ex.Message;
                obeLog.DetalleError = ex.StackTrace;
                Log.Grabar(obeLog);
            }
            return rpta;
        }

        public string listarBusqueda()
        {
            string rpta = "";
            string data = Request.Form["Data"];
            daSQL odaSQL = new daSQL("conecc");
            rpta = odaSQL.EjecutarComando("dbo.paMapIntBusquedaGlobal", "@pvcdata", data);
            if (!String.IsNullOrEmpty(rpta))
            {
                byte[] buffer = Encoding.UTF8.GetBytes(rpta);
                rpta = Encoding.UTF8.GetString(buffer);
            }
            return rpta;
        }

        public string listarBusquedaCoordenadas(string id)
        {
            string rpta = "";
            daSQL odaSQL = new daSQL("conecc");
            rpta = odaSQL.EjecutarComando("dbo.paMapIntGetLayerRedVial", "@pvcdata", id);
            return rpta;
        }

        public string buscarCapasAvanzada()
        {
            string rpta = "";
            string data = Request.Form["Data"];
            daSQL odaSQL = new daSQL("conecc");
            rpta = odaSQL.EjecutarComando("dbo.paMapIntRptaBuscAvanzada", "@pvcdata", data);
            return rpta;
        }

        public FileResult descargarManual()
        {
            FileResult rpta = null;
            try
            {
                string rutaArchivoManualPDF = ConfigurationManager.AppSettings["RutaArchivoManualPDF"];
                if (io.File.Exists(rutaArchivoManualPDF))
                {
                    byte[] buffer = io.File.ReadAllBytes(rutaArchivoManualPDF);
                    rpta = File(buffer, "application/pdf");
                }

            }
            catch (Exception ex)
            {
                beLog obeLog = new beLog();
                obeLog.MensajeError = ex.Message;
                obeLog.DetalleError = ex.StackTrace;
                Log.Grabar(obeLog);
            }
            return rpta;
        }

        public string listarDatosPacri(string id)
        {
            string rpta = "";
            daSQL odaSQL = new daSQL("conecc");
            rpta = odaSQL.EjecutarComando("dbo.paMapIntMpacris", "@pvcdata", id);
            return rpta;
        }

        public async Task<string> ValidarLogin()
        {
            string rpta = "";
            string nombreUsuario = "";
            string archivoLog = ConfigurationManager.AppSettings["RutaArchivoLog"];

            try
            {
                string usuario = Request.Form["usuario"];
                string clave = Request.Form["clave"];

                //decodificar de base64
                // Convertir la cadena Base64 a un arreglo de bytes
                byte[] decodedBytes = Convert.FromBase64String(clave);

                // Convertir los bytes decodificados a una cadena UTF-8
                string passwordDesencriptado = Encoding.UTF8.GetString(decodedBytes);

                //string codigoIngresado = Request.Form["captcha"];
                //string codigoGenerado = Session["codigoGenerado"].ToString();

                //string claveDB = Seguridad.cifrarSHA256Hex(clave);
                //string login = usuario + "|" + claveDB;

                daSQL odaSQL = new daSQL("conecc");
                //string datosUsuario = odaSQL.EjecutarComando("paIdenMUsuario_ValidarLogin", "@pvcData", login);

                using (var _context = new PrincipalContext(ContextType.Domain))
                {
                    if (_context.ValidateCredentials(usuario, passwordDesencriptado))
                    {
                        using (var _user = UserPrincipal.FindByIdentity(_context, usuario))
                        {
                            UserPrincipal user = UserPrincipal.FindByIdentity(_context, usuario);
                            if (user != null)
                            {
                                if (user.IsAccountLockedOut())
                                {
                                    rpta = "Error: La cuenta del Usuario esta bloqueada";
                                }
                                else
                                {
                                    if (user.Enabled.HasValue)
                                    {
                                        if (user.Enabled.Value)
                                        {
                                            nombreUsuario = _user.Name;
                                            string keyUser = _user.SamAccountName;
                                            Session["idUsuario"] = keyUser;
                                            rpta = odaSQL.EjecutarComando("dbo.paMapIntValidarPerfil", "@pvcdata", keyUser);
                                        }
                                        else rpta = "Error: La cuenta del Usuario esta deshabilitada";
                                    }
                                }
                            }
                            else
                            {
                                rpta = "Error: El Usuario no existe en el AD";
                            }
                        }
                    }
                    else
                    {
                        rpta = "Error: La Contraseña del Usuario es incorrecta";
                    }
                }
            }
            catch (Exception ex)
            {
                rpta = "Error: No se puede conectar al AD";
                beLog obeLog = new beLog();
                obeLog.MensajeError = ex.Message;
                obeLog.DetalleError = ex.StackTrace;
                Log.Grabar(obeLog);
            }
            //System.Threading.Thread.Sleep(5000);
            rpta = nombreUsuario + "~" + rpta;
            return rpta;
        }

        public ActionResult SignOut()
        {
            Session.Clear();
            Session.Abandon();
            return RedirectToAction("SignIn");
        }

    }
}