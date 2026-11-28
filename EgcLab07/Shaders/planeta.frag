#version 330 core

// Varianta C: planeta. Relieful este un fbm 3D calculat din pozitia punctului pe sfera.

in vec3 vColor;
in vec2 vUV;
in vec3 vLocalPos;

uniform bool uShowUV;
uniform float uTime;
uniform vec3 uSeed;            // "samanta" planetei: deplaseaza zgomotul 3D (se schimba cu un Tween)
uniform float uSeaLevel;       // nivelul marii, in unitatile fbm
uniform float uScale;          // marimea continentelor
uniform float uIceLatitude;    // |y| de la care incep calotele de gheata (0 = ecuator, 1 = pol)
uniform float uCloudAmount;    // 0 = fara nori, 1 = nori (Tween)
uniform float uCloudSpeed;     // viteza norilor
uniform vec3 uOceanDeep;
uniform vec3 uOceanShallow;

out vec4 FragColor;

float hash(vec3 p)
{
    uvec3 q = uvec3(ivec3(p));    
    q = q * uvec3(1597334673u, 3812015801u, 2798796415u);
    uint n = (q.x ^ q.y ^ q.z) * 1597334673u;
    return float(n) * (1.0 / 4294967295.0);
}

// Zgomot valoare 3D: 8 colturi, interpolare pe x, apoi pe y, apoi pe z.
float valueNoise(vec3 p)
{
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);

    float c000 = hash(i);
    float c100 = hash(i + vec3(1.0, 0.0, 0.0));
    float c010 = hash(i + vec3(0.0, 1.0, 0.0));
    float c110 = hash(i + vec3(1.0, 1.0, 0.0));
    float c001 = hash(i + vec3(0.0, 0.0, 1.0));
    float c101 = hash(i + vec3(1.0, 0.0, 1.0));
    float c011 = hash(i + vec3(0.0, 1.0, 1.0));
    float c111 = hash(i + vec3(1.0, 1.0, 1.0));

    float z0 = mix(mix(c000, c100, u.x), mix(c010, c110, u.x), u.y);
    float z1 = mix(mix(c001, c101, u.x), mix(c011, c111, u.x), u.y);
    return mix(z0, z1, u.z);
}

float fbm(vec3 p)
{
    float sum = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++)
    {
        sum += amplitude * valueNoise(p);
        p *= 2.0;
        amplitude *= 0.5;
    }
    return sum;
}

void main()
{
    if (uShowUV)
    {
        FragColor = vec4(vUV, 0.0, 1.0);
        return;
    }

    // Pozitia pe sfera unitate, din UV (u = longitudine, v = latitudine).
    // Daca procedural.vert ofera vLocalPos, se poate folosi normalize(vLocalPos) in locul acestor 3 randuri.
    vec3 pos = normalize(vLocalPos);

    // Inaltimea terenului si pozitia fata de nivelul marii.
    float h = fbm(pos * uScale + uSeed);
    float t = h - uSeaLevel;

    // Ocean: mai deschis langa tarm.
    vec3 ocean = mix(uOceanDeep, uOceanShallow, smoothstep(-0.20, 0.0, t));

    // Uscat: plaja, campie, padure, munte, zapada - treceri line dupa inaltime.
    vec3 land = vec3(0.86, 0.80, 0.55);                                         // plaja
    land = mix(land, vec3(0.45, 0.62, 0.25), smoothstep(0.02, 0.05, t));        // campie
    land = mix(land, vec3(0.13, 0.36, 0.16), smoothstep(0.06, 0.10, t));        // padure
    land = mix(land, vec3(0.46, 0.42, 0.40), smoothstep(0.14, 0.19, t));        // munte
    land = mix(land, vec3(0.95, 0.96, 0.98), smoothstep(0.23, 0.28, t));        // zapada

    vec3 color = mix(ocean, land, smoothstep(-0.006, 0.006, t));

    // Calote de gheata, cu margine neregulata (pragul latitudinii este deformat de zgomot).
    float edge = uIceLatitude + (fbm(pos * 4.0 + uSeed) - 0.5) * 0.35;
    float ice = smoothstep(edge - 0.02, edge + 0.02, abs(pos.y));
    color = mix(color, vec3(0.93, 0.96, 1.0), ice);

    // Nori: un al doilea zgomot, care se misca in timp.
    vec3 q = pos * 3.0 + vec3(5.2, 1.3, 8.7) + vec3(uTime * uCloudSpeed, 0.0, uTime * uCloudSpeed * 0.5);
    float cloud = smoothstep(0.48, 0.68, fbm(q)) * uCloudAmount;
    color = mix(color, vec3(1.0), cloud * 0.9);

    FragColor = vec4(color * vColor, 1.0);
}