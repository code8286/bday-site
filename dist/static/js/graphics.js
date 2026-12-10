import { createGlass } from './glass.js';
/** Persistent, dependency-free WebGL artwork. Coordinates returned by render are
 * viewport CSS pixels so the semantic HTML controls can track the sculpture. */
export function createGraphics(canvas) {
    let gl, program, buffer;
    let lost = false;
    try {
        gl = canvas.getContext('webgl', {
            alpha: false,
            antialias: true,
            powerPreference: 'high-performance',
        });
        if (!gl) return fallback();
        const vertex = `attribute vec2 position;
      void main(){gl_Position=vec4(position,0.,1.);}`;
        const fragment = `precision highp float;
      uniform vec2 resolution, pointer, velocity;
      uniform float clock, mode, progress, dissolve, active, interaction;
      uniform vec4 nodes[12];
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float line(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float h=clamp(dot(p-a,d)/max(dot(d,d),.0001),0.,1.);return length(p-a-h*d);}
      float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
      void main(){
        vec2 uv=(gl_FragCoord.xy-.5*resolution)/resolution.y;
        vec2 mouse=vec2((pointer.x-.5)*resolution.x/resolution.y,.5-pointer.y);
        float t=clock;
        vec3 blush=vec3(.966,.824,.895);
        vec3 petal=vec3(.89,.605,.755);
        vec3 pearl=vec3(1.,.981,.99);
        float n=noise(uv*3.2+vec2(t*.035,-t*.023));
        float n2=noise(uv*6.-vec2(t*.021,t*.03));
        float d=length(uv-mouse);
        float ripple=sin(d*23.-t*2.1)*exp(-d*5.)*min(length(velocity)*4.+.18,1.);
        float bands=sin(uv.x*8.+n*4.+t*.22+ripple*2.)*cos(uv.y*7.-n2*3.-t*.14);
        float glow=exp(-length(uv-vec2(-.18,.02))*2.1)*.48+exp(-length(uv-vec2(.35,-.24))*4.)*.3;
        float folds=smoothstep(-.78,.76,bands)*(.34+.62*glow);
        vec3 col=mix(blush,petal,folds);
        col=mix(col,pearl,exp(-d*4.)*(.16+progress*.45));
        vec2 flow = uv * 2.6 + vec2(n - n2, n2) + velocity * .055;
        float fold = sin(flow.x * 2.2 + flow.y * 1.8 + ripple * .8 + n * 3. - t * .18);
        float caustic = exp(-abs(fold) * 8.) * (1. - smoothstep(.12, .72, length(uv + vec2(.12, .04))));
        col=mix(col,pearl,caustic*(.42+.32*n));
        col=mix(col,pearl,max(0.,ripple)*.18);
        if(mode>.5){
          col=vec3(.066,.035,.067)+vec3(.19,.10,.16)*exp(-length(uv+vec2(.0,.18))*2.4);
          // The lower-power shader keeps the pink flowers and the scroll anchors.
          for(int i=0;i<11;i++){
            float dist=line(uv,nodes[i].xy,nodes[i+1].xy);
            col=mix(col,vec3(.55,.32,.48),.0015/(dist+.006));
          }
          for(int i=0;i<12;i++){
            vec4 item=nodes[i];
            vec2 p=uv-item.xy;
            float c=cos(item.w), s=sin(item.w);
            p=mat2(c,-s,s,c)*p;
            float radius=item.z;
            vec2 q=p/max(radius,.0001);
            float shape=box(q,vec2(.98,.46),.33);
            float inside=1.-smoothstep(-.025,.025,shape);
            float edge=exp(-abs(shape)*28.);
            float rim=exp(-abs(shape+.045)*25.);
            float selected=1.-step(.25,abs(float(i)-active));
            float core=exp(-dot(q*vec2(.8,1.6),q*vec2(.8,1.6))*2.);
            vec3 glass=mix(vec3(.18,.09,.17),vec3(.61,.45,.56),.5+.5*sin(q.x*2.+q.y*4.+float(i)));
            glass=mix(glass,pearl,core*.4);
            col=mix(col,glass,inside*.49);
            col=mix(col,pearl,edge*(.29+selected*.38));
            col=mix(col,vec3(.72,.38,.56),rim*.27);
            col=mix(col,pearl,inside*exp(-abs(q.y+.38+q.x*.18)*25.)*.48);
            col=mix(col,pearl,inside*exp(-length(q-vec2(-.62,.23))*5.)*.45);
            vec2 flower=q-vec2(mod(float(i),2.)<.5 ? .55 : -.55,.22);
            float opened=1.-step(.25,abs(float(i)-interaction));
            float angle=atan(flower.y,flower.x);
            float lobes=.37+.13*cos(angle*5.);
            float blossom=1.-smoothstep(lobes-.020,lobes+.020,length(flower));
            float bud=1.-smoothstep(.18,.20,length(flower*vec2(1.15,.72)));
            vec3 petals=mix(vec3(.43,.17,.34),vec3(.95,.64,.80),clamp(length(flower)*1.55,0.,1.));
            col=mix(col,petals,mix(bud*.85,blossom*.94,opened));
            col=mix(col,vec3(.96,.73,.49),exp(-length(flower)*22.)*.95*opened);
          }
        }
        col+=(hash(gl_FragCoord.xy+floor(t*8.))-.5)*.009;
        col=mix(col,pearl,dissolve*(1.-smoothstep(.0,.8,length(uv)))*.32);
        gl_FragColor=vec4(col,1.);
      }`;
        function shader(type, source) {
            const s = gl.createShader(type);
            gl.shaderSource(s, source);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
                throw new Error(gl.getShaderInfoLog(s));
            return s;
        }
        const vs = shader(gl.VERTEX_SHADER, vertex),
            fs = shader(gl.FRAGMENT_SHADER, fragment);
        program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS))
            throw new Error(gl.getProgramInfoLog(program));
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW,
        );
        gl.useProgram(program);
        const position = gl.getAttribLocation(program, 'position');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        const locations = Object.fromEntries(
            [
                'resolution',
                'pointer',
                'velocity',
                'clock',
                'mode',
                'progress',
                'dissolve',
                'active',
                'interaction',
                'nodes[0]',
            ].map((k) => [k, gl.getUniformLocation(program, k)]),
        );
        const onLost = (e) => {
            e.preventDefault();
            lost = true;
        };
        canvas.addEventListener('webglcontextlost', onLost);
        const glassScene = createGlass(canvas);
        let hasSpatialAtmosphere = false;
        function render(state) {
            const physicalAnchors = glassScene?.render(state);
            hasSpatialAtmosphere =
                state.view === 'hub' && Boolean(physicalAnchors);
            if (hasSpatialAtmosphere) return physicalAnchors;
            if (state.view === 'month') return null;
            if (lost || gl.isContextLost()) return null;
            const width = window.innerWidth,
                height = window.innerHeight;
            const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
            const w = Math.max(1, Math.round(width * ratio)),
                h = Math.max(1, Math.round(height * ratio));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
            gl.viewport(0, 0, w, h);
            gl.useProgram(program);
            const pointer = state.pointer || { x: 0.5, y: 0.5, vx: 0, vy: 0 };
            const scroll = Math.max(0, Math.min(1, state.scroll || 0));
            const selected = Number.isInteger(state.activeMonth)
                ? state.activeMonth
                : -1;
            const zoom = Math.max(0, Math.min(1, state.zoom || 0));
            const hub = state.view === 'hub' || state.view === 'month';
            const values = new Float32Array(48),
                anchors = [];
            const spacing = Math.max(105, Math.min(180, height * 0.22));
            const widthFactor = Math.min(width * 0.2, 150);
            const time = state.reducedMotion ? 0 : state.time || 0;
            for (let i = 0; i < 12; i++) {
                const angle = i * 0.85 + scroll * 2.8;
                const z = Math.cos(angle);
                let x =
                    width * 0.5 +
                    Math.sin(angle) * widthFactor +
                    (pointer.x - 0.5) * (state.reducedMotion ? 0 : 12);
                let y =
                    height * 0.5 +
                    (i - scroll * 11) * spacing +
                    (pointer.y - 0.5) * (state.reducedMotion ? 0 : 8);
                let radius =
                    Math.max(48, Math.min(92, width * 0.115)) *
                    (0.86 + (0.14 * (z + 1)) / 2);
                if (selected >= 0 && zoom > 0) {
                    const a = selected * 0.85 + scroll * 2.8;
                    const sx =
                        width * 0.5 +
                        Math.sin(a) * widthFactor +
                        (pointer.x - 0.5) * (state.reducedMotion ? 0 : 12);
                    const sy =
                        height * 0.5 +
                        (selected - scroll * 11) * spacing +
                        (pointer.y - 0.5) * (state.reducedMotion ? 0 : 8);
                    const scale = 1 + zoom * 1.25;
                    x =
                        width * 0.5 +
                        (x - sx) * scale +
                        (sx - width * 0.5) * (1 - zoom);
                    y =
                        height * 0.5 +
                        (y - sy) * scale +
                        (sy - height * 0.5) * (1 - zoom);
                    radius *= scale;
                }
                values.set(
                    [
                        (x - width * 0.5) / height,
                        (height * 0.5 - y) / height,
                        radius / height,
                        Math.sin(angle) * 0.35,
                    ],
                    i * 4,
                );
                anchors.push({
                    x,
                    y,
                    visible:
                        hub &&
                        x > 30 &&
                        x < width - 30 &&
                        y > 24 &&
                        y < height - 24,
                    depth: z,
                });
            }
            gl.uniform2f(locations.resolution, w, h);
            gl.uniform2f(locations.pointer, pointer.x, pointer.y);
            gl.uniform2f(locations.velocity, pointer.vx || 0, pointer.vy || 0);
            gl.uniform1f(locations.clock, time);
            gl.uniform1f(locations.mode, hub ? 1 : 0);
            gl.uniform1f(locations.progress, state.progress || 0);
            gl.uniform1f(locations.dissolve, state.dissolve || 0);
            gl.uniform1f(locations.active, selected);
            gl.uniform1f(
                locations.interaction,
                Number.isInteger(state.interactionMonth)
                    ? state.interactionMonth
                    : -1,
            );
            gl.uniform4fv(locations['nodes[0]'], values);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
            return anchors;
        }
        return {
            render,
            get hasSpatialAtmosphere() {
                return hasSpatialAtmosphere;
            },
            dispose() {
                glassScene?.dispose();
                canvas.removeEventListener('webglcontextlost', onLost);
                gl.deleteBuffer(buffer);
                gl.deleteProgram(program);
            },
        };
    } catch (error) {
        console.warn(
            'WebGL artwork unavailable; using accessible fallback.',
            error,
        );
        if (gl && buffer) gl.deleteBuffer(buffer);
        if (gl && program) gl.deleteProgram(program);
        return fallback();
    }
}
function fallback() {
    return {
        render() {
            return null;
        },
        dispose() {},
    };
}
