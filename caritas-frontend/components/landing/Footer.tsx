import { Heart, Phone, Mail, MapPin } from "lucide-react";
import { FacebookIcon, TwitterIcon, InstagramIcon } from "@/components/ui/SocialIcons";
import { APP_NAME } from "@/lib/brand";

/** Footer global de la aplicación. */
export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 py-16 px-8 border-t border-slate-800">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
        <div className="col-span-1 md:col-span-1">
          <div className="flex items-center gap-2 mb-6">
            <div className="bg-red-600 p-1.5 rounded-lg text-white">
              <Heart size={20} fill="currentColor" />
            </div>
            <span className="text-2xl font-black text-white tracking-tighter">{APP_NAME}</span>
          </div>
          <p className="text-sm leading-relaxed">
            Plataforma de gestión inteligente apoyada en IA para conectar voluntarios, donantes y
            personas que necesitan apoyo en nuestra comunidad.
          </p>
        </div>

        <div>
          <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-sm">Contacto</h4>
          <ul className="space-y-4 text-sm">
            <li className="flex items-center gap-3 hover:text-white cursor-pointer transition-colors">
              <Phone size={16} /> +34 900 111 222
            </li>
            <li className="flex items-center gap-3 hover:text-white cursor-pointer transition-colors">
              <Mail size={16} /> hola@vincle.app
            </li>
            <li className="flex items-center gap-3 hover:text-white cursor-pointer transition-colors">
              <MapPin size={16} /> Calle de la Esperanza, 12
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-sm">
            Enlaces Rápidos
          </h4>
          <ul className="space-y-4 text-sm">
            <li><a href="#" className="hover:text-white transition-colors">Sobre Nuestra Labor</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Portal de Transparencia</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Preguntas Frecuentes</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Política de Privacidad</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold mb-6 uppercase tracking-widest text-sm">
            Nuestras Redes
          </h4>
          <p className="text-sm mb-4">
            Síguenos para conocer nuestras últimas campañas y casos de éxito.
          </p>
          <div className="flex gap-3">
            <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-red-600 hover:text-white transition-colors">
              <FacebookIcon size={18} />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-blue-400 hover:text-white transition-colors">
              <TwitterIcon size={18} />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-pink-600 hover:text-white transition-colors">
              <InstagramIcon size={18} />
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center text-xs">
        <p>© {new Date().getFullYear()} Comunidad {APP_NAME}. Hackathon Edition.</p>
        <p className="mt-4 md:mt-0 flex items-center gap-1">
          Diseñado con <Heart size={12} className="text-red-500" fill="currentColor" /> para hacer el bien.
        </p>
      </div>
    </footer>
  );
}
