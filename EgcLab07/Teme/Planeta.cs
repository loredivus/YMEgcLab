// Varianta C: planeta
using OpenTK.Mathematics;
using OpenTK.Windowing.GraphicsLibraryFramework;

namespace Egc;

/// <summary>
/// Tema: o planetă generată procedural (planet.frag). C# trimite doar valori (uniforme):
/// sămânța zgomotului (vec3, cu Tween), nivelul mării, latitudinea gheții, norii (Tween), culorile oceanului.
/// G = planetă nouă (sămânța trece lin spre o valoare aleatoare); Space = ascunde / arată norii (lin).
/// </summary>
public sealed class Planeta : Scene
{
    private const string NewPlanet = "planetă nouă";
    private const string ToggleClouds = "nori: arată / ascunde";

    private Material _planet = null!;
    private Tween _seed = null!;
    private Tween _clouds = null!;          // se folosește componenta X (0 = fără nori, 1 = nori)
    private bool _cloudsOn = true;
    private readonly Random _random = new(11);

    public override string Name => "planeta";

    public override IEnumerable<string> ActionNames => [NewPlanet, ToggleClouds];

    public override string Status => $"nori: {(_cloudsOn ? "da" : "nu")}";

    protected override void Load(Input input)
    {
        CameraPosition = new Vector3(0.0f, 0.0f, 4.5f);
        CameraTarget = Vector3.Zero;

        input.Bind(NewPlanet, Keys.G);
        input.Bind(ToggleClouds, Keys.Space);

        Mesh sphere = AddMesh(Shapes.ShadedSphere(1.5f, 64, 32));

        _planet = AddMaterial("planetă", "procedural.vert", "planeta.frag")
            .Param("uSeaLevel", 0.2f, 0.8f, 0.48f)
            .Param("uIceLatitude", 0.3f, 1.0f, 0.85f)
            .Param("uScale", 0.5f, 6.0f, 2.5f)
            .Param("uCloudSpeed", 0.0f, 1.0f, 0.05f);

        _planet.Uniforms.Set("uOceanDeep", new Vector3(0.03f, 0.12f, 0.40f));
        _planet.Uniforms.Set("uOceanShallow", new Vector3(0.12f, 0.55f, 0.75f));

        var seed0 = new Vector3(1.7f, 4.2f, 2.9f);
        _seed = new Tween(seed0, seed0, 2.0f, Easing.EaseInOut);
        _planet.Uniforms.Set("uSeed", seed0);

        var on = new Vector3(1.0f, 0.0f, 0.0f);
        _clouds = new Tween(on, on, 1.0f, Easing.EaseInOut);
        _planet.Uniforms.Set("uCloudAmount", 1.0f);

        SceneObject ball = AddObject("planeta", sphere, _planet);
        ball.Spin = new Vector3(0, 10, 0);
    }

    public override void Update(float dt, Input input)
    {
        base.Update(dt, input);

        if (input.WasPressed(NewPlanet))
        {
            _seed.GoTo(RandomSeed(), 2.0f);
            ConsolePanel.PrintMessage("planetă nouă");
        }

        if (input.WasPressed(ToggleClouds))
        {
            _cloudsOn = !_cloudsOn;
            _clouds.GoTo(new Vector3(_cloudsOn ? 1.0f : 0.0f, 0.0f, 0.0f), 1.0f);
        }

        _seed.Update(dt);
        _clouds.Update(dt);

        // La fiecare cadru: valorile tween-urilor se copiază în uniforme.
        _planet.Uniforms.Set("uSeed", _seed.Value);
        _planet.Uniforms.Set("uCloudAmount", _clouds.Value.X);
    }

    /// <summary>O sămânță aleatoare: trei valori în [-10, 10].</summary>
    private Vector3 RandomSeed() => new(
        _random.NextSingle() * 20.0f - 10.0f,
        _random.NextSingle() * 20.0f - 10.0f,
        _random.NextSingle() * 20.0f - 10.0f);

    public override IEnumerable<string> Describe()
    {
        foreach (string line in base.Describe()) yield return line;
        yield return $"Sămânța      : {UniformSet.Format(_seed.Value)}";
        yield return $"Norii        : {_clouds.Value.X:0.##}";
    }
}