import { resource as r, type LearningPath, type Lesson } from './types';

/**
 * Ruta de backend con Java y Spring Boot (docs/vision.md).
 * Meta: entender el backend que se usa en el trabajo y poder programarlo sin IA.
 * Cada módulo se trabaja en sesiones de 30 minutos.
 */
const dev = 'https://dev.java/learn/';
const guide = (slug: string) => `https://spring.io/guides/gs/${slug}/`;
const boot = (path: string) => `https://docs.spring.io/spring-boot/reference/${path}`;
const framework = (path: string) => `https://docs.spring.io/spring-framework/reference/${path}`;

const stages: Lesson[] = [
  {
    id: 'sb-read-project', title: 'Leer un proyecto Spring Boot', phase: 'Orientarte', hours: [2, 4],
    goal: 'Abrir un proyecto Spring Boot y explicar qué hace cada carpeta y cómo arranca.',
    explanation: 'Un proyecto Spring Boot casi siempre tiene la misma forma: el pom.xml declara dependencias y versiones; src/main/java guarda el código, empezando por la clase con @SpringBootApplication; src/main/resources guarda application.properties o application.yml; src/test guarda las pruebas. Las clases se agrupan por capa (controller, service, repository) o por función. Antes de cambiar nada, aprende a ubicarte: de dónde llega una petición, qué clase la atiende y dónde se guarda el dato.',
    example: '@SpringBootApplication\npublic class TiendaApplication {\n  public static void main(String[] args) {\n    SpringApplication.run(TiendaApplication.class, args);\n  }\n}\n// Escanea este paquete y sus subpaquetes en busca de beans.',
    resources: [
      r('Spring Initializr', 'https://start.spring.io/', 'Genera un proyecto con Spring Web y descárgalo. Compara su estructura con la del proyecto de tu trabajo.', 'Inglés; interfaz sencilla'),
      r('Spring Boot · estructura del código', boot('using/structuring-your-code.html'), 'Lee por qué la clase principal va en el paquete raíz y qué pasa si una clase queda fuera.'),
      r('Spring · guía Building an Application', guide('spring-boot'), 'Sigue la guía y ejecuta la aplicación. Anota qué hace cada anotación que aparece.'),
    ],
    practice: [
      'Sin IA, dibuja en papel el mapa de carpetas del proyecto de tu trabajo y marca la clase principal.',
      'Encuentra en el pom.xml la versión de Java y de Spring Boot. Anota tres dependencias y para qué sirve cada una.',
      'Elige un endpoint del trabajo y sigue su recorrido: controlador, servicio y repositorio. Escribe los nombres de las clases.',
    ],
    exercise: { prompt: 'Si creas un controlador en un paquete que no está debajo del paquete de la clase con @SpringBootApplication, ¿qué pasa?', answer: 'Spring no lo encuentra al escanear componentes, así que el endpoint no existe aunque el código compile. Se resuelve moviendo la clase bajo el paquete raíz o declarando el paquete a escanear.' },
    deliverable: 'Un mapa del proyecto del trabajo con el recorrido completo de un endpoint, escrito por ti.',
    criteria: ['Explico para qué sirve cada carpeta principal sin consultar.', 'Encuentro la versión de Java y de Spring Boot en el pom.xml.', 'Sigo un endpoint del controlador al repositorio.'],
    review: 'Otro día, toma un endpoint distinto y sigue su recorrido sin mirar tu mapa.',
  },
  {
    id: 'sb-java-in-spring', title: 'El Java que aparece en Spring', phase: 'Orientarte', hours: [4, 7],
    goal: 'Leer clases, interfaces, anotaciones, records y Optional sin adivinar qué hacen.',
    explanation: 'El código Spring usa mucho Java que con IA pasa desapercibido. Una interfaz define qué se puede hacer y una clase lo implementa: así funcionan los repositorios. Una anotación como @Service no ejecuta código por sí sola, es una marca que Spring lee al arrancar. Un record es una clase inmutable para transportar datos, ideal para DTOs. Optional representa un valor que puede faltar y te obliga a decidir qué hacer en ese caso. Los streams transforman listas: filter, map y collect.',
    example: 'public record ProductoDto(Long id, String nombre, BigDecimal precio) {}\n\nOptional<Producto> encontrado = repositorio.findById(id);\nProducto p = encontrado.orElseThrow(() -> new NoEncontrado(id));\n\nList<String> nombres = productos.stream()\n  .filter(x -> x.getPrecio().compareTo(BigDecimal.TEN) > 0)\n  .map(Producto::getNombre)\n  .toList();',
    resources: [
      r('Dev.java · interfaces', dev + 'interfaces/', 'Lee cómo una clase implementa una interfaz. Escribe una interfaz con dos métodos y una clase que la implemente.'),
      r('Dev.java · anotaciones', dev + 'annotations/', 'Entiende qué es una anotación y quién la lee. Relaciónalo con @Service y @Override.'),
      r('Dev.java · records', dev + 'records/', 'Crea un record, imprímelo y compara con una clase normal con getters.'),
      r('Dev.java · streams', dev + 'api/streams/', 'Practica filter, map y collect con una lista de objetos propios.'),
    ],
    practice: [
      'Sin IA, escribe una interfaz Notificador y dos implementaciones. Cámbialas sin tocar el código que las usa.',
      'Reescribe un bucle for del trabajo como stream y otra vez como bucle. Explica cuál se lee mejor y por qué.',
      'Busca tres usos de Optional en el código del trabajo y explica qué pasa cuando el valor falta.',
    ],
    exercise: { prompt: '¿Qué diferencia hay entre optional.get() y optional.orElseThrow(...)?', answer: 'Los dos devuelven el valor si existe. get() lanza una NoSuchElementException genérica si falta; orElseThrow te deja lanzar una excepción con significado, como "producto 5 no encontrado", que luego el manejador de errores convierte en un 404.' },
    deliverable: 'Un pequeño programa propio con interfaz, record, Optional y un stream, escrito sin IA.',
    criteria: ['Explico qué es una anotación y quién la interpreta.', 'Uso Optional sin llamar a get() a ciegas.', 'Convierto un bucle en stream y de regreso.'],
    review: 'Mañana, sin mirar, escribe de memoria el ejemplo del stream con un caso distinto.',
  },
  {
    id: 'sb-beans-di', title: 'Beans e inyección de dependencias', phase: 'El corazón de Spring', hours: [3, 5],
    goal: 'Explicar quién crea los objetos en Spring y cómo llegan a cada clase.',
    explanation: 'En Spring no haces new de tus servicios. Al arrancar, Spring crea un objeto, llamado bean, por cada clase marcada con @Component, @Service, @Repository o @Controller, y los guarda en el contexto. Cuando una clase pide otra en su constructor, Spring le entrega el bean correspondiente: eso es la inyección de dependencias. Inyectar por constructor deja las dependencias explícitas y facilita las pruebas. Si hay dos beans del mismo tipo, Spring no sabe cuál usar y falla al arrancar.',
    example: '@Service\npublic class PedidoService {\n  private final PedidoRepository repositorio;\n\n  public PedidoService(PedidoRepository repositorio) {\n    this.repositorio = repositorio; // Spring lo entrega\n  }\n}',
    resources: [
      r('Spring Framework · el contenedor IoC', framework('core/beans/introduction.html'), 'Lee la introducción. Anota con tus palabras qué es un bean y qué es el contenedor.'),
      r('Spring Boot · beans e inyección', boot('using/spring-beans-and-dependency-injection.html'), 'Fíjate en la recomendación de inyectar por constructor y en el ejemplo.'),
    ],
    practice: [
      'Sin IA, crea un servicio que dependa de un repositorio falso y otro servicio que dependa del primero.',
      'Provoca el error de dos beans del mismo tipo. Lee el mensaje completo y resuélvelo con @Primary o @Qualifier.',
      'En el código del trabajo, encuentra una clase con varias dependencias y explica quién se las da.',
    ],
    exercise: { prompt: 'Una clase usa @Autowired sobre un campo privado. ¿Qué problema trae al probarla?', answer: 'Para probarla sin Spring no hay forma limpia de poner esa dependencia: el campo es privado y no hay constructor. Con inyección por constructor pasas un objeto falso directamente en la prueba.' },
    deliverable: 'Un ejemplo con tres beans encadenados y la explicación del error de beans duplicados que provocaste.',
    criteria: ['Explico qué es un bean y quién lo crea.', 'Inyecto dependencias por constructor.', 'Leo y resuelvo un error de beans duplicados.'],
    review: 'Otro día, explica en voz alta el arranque de Spring como si se lo contaras a alguien que no programa.',
  },
  {
    id: 'sb-rest', title: 'Controladores REST', phase: 'El corazón de Spring', hours: [4, 6],
    goal: 'Escribir y leer endpoints REST con sus códigos de respuesta correctos.',
    explanation: 'Un @RestController recibe peticiones HTTP y devuelve datos, normalmente JSON. @GetMapping, @PostMapping, @PutMapping y @DeleteMapping enlazan un método con un verbo y una ruta. @PathVariable toma un valor de la ruta, @RequestParam de la query y @RequestBody convierte el JSON del cuerpo en un objeto. ResponseEntity te deja elegir el código: 200 si salió bien, 201 al crear, 404 si no existe, 400 si los datos son inválidos. El controlador solo traduce HTTP: la lógica va en el servicio.',
    example: '@RestController\n@RequestMapping("/api/productos")\npublic class ProductoController {\n  private final ProductoService servicio;\n  public ProductoController(ProductoService servicio) { this.servicio = servicio; }\n\n  @GetMapping("/{id}")\n  public ProductoDto uno(@PathVariable Long id) { return servicio.buscar(id); }\n\n  @PostMapping\n  public ResponseEntity<ProductoDto> crear(@RequestBody NuevoProducto datos) {\n    ProductoDto creado = servicio.crear(datos);\n    return ResponseEntity.status(HttpStatus.CREATED).body(creado);\n  }\n}',
    resources: [
      r('Spring · guía REST service', guide('rest-service'), 'Sigue la guía y luego agrega un endpoint propio que no esté en ella.'),
      r('Spring MVC · parámetros de los métodos', framework('web/webmvc/mvc-controller/ann-methods.html'), 'Consulta la tabla de argumentos. Úsala como referencia, no la memorices.'),
    ],
    practice: [
      'Sin IA, crea un CRUD de una entidad simple en memoria con los cuatro verbos.',
      'Prueba cada endpoint con curl o Postman y anota el código de respuesta de cada caso.',
      'Elige un controlador del trabajo y explica qué devuelve cada método y con qué código.',
    ],
    exercise: { prompt: '¿Por qué no conviene poner la lógica de negocio dentro del controlador?', answer: 'Porque mezcla HTTP con reglas del negocio. Esa lógica no se puede reutilizar desde otro lugar, como una tarea programada, y para probarla tendrías que simular peticiones HTTP. En el servicio se prueba con una llamada directa.' },
    deliverable: 'Un CRUD propio funcionando y una tabla de cada endpoint con su verbo, ruta y códigos posibles.',
    criteria: ['Uso el verbo y el código HTTP correctos en cada endpoint.', 'Distingo @PathVariable, @RequestParam y @RequestBody.', 'Mantengo la lógica fuera del controlador.'],
    review: 'Otro día, reconstruye el CRUD desde cero en menos tiempo, sin mirar el anterior.',
  },
  {
    id: 'sb-validation-errors', title: 'DTOs, validación y errores', phase: 'APIs bien hechas', hours: [3, 5],
    goal: 'Rechazar datos inválidos y responder errores claros y consistentes.',
    explanation: 'No expongas tus entidades directamente: usa DTOs para lo que entra y lo que sale. Con Bean Validation marcas reglas en el DTO, como @NotBlank o @Positive, y con @Valid en el controlador Spring las revisa antes de llamar a tu código. Si fallan, lanza una excepción. Con @RestControllerAdvice y @ExceptionHandler centralizas cómo se convierte cada excepción en una respuesta, así todos los errores de la API tienen la misma forma.',
    example: 'public record NuevoProducto(@NotBlank String nombre, @Positive BigDecimal precio) {}\n\n@PostMapping\npublic ProductoDto crear(@Valid @RequestBody NuevoProducto datos) { ... }\n\n@RestControllerAdvice\nclass Errores {\n  @ExceptionHandler(NoEncontrado.class)\n  ResponseEntity<String> noEncontrado(NoEncontrado e) {\n    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());\n  }\n}',
    resources: [
      r('Spring Boot · validación', boot('io/validation.html'), 'Lee qué dependencia necesitas y cómo se activa la validación.'),
      r('Spring MVC · controller advice', framework('web/webmvc/mvc-controller/ann-advice.html'), 'Entiende cómo un manejador aplica a todos los controladores.'),
    ],
    practice: [
      'Sin IA, agrega validaciones a tu CRUD y prueba tres datos inválidos distintos.',
      'Crea un manejador global que convierta "no encontrado" en 404 y la validación en 400 con la lista de campos.',
      'Revisa cómo maneja los errores la API del trabajo y anota en qué se parece a la tuya.',
    ],
    exercise: { prompt: 'Envías un precio negativo y la API responde 500. ¿Qué falta revisar?', answer: 'Que el DTO tenga @Positive, que el parámetro tenga @Valid y que esté la dependencia de validación. Si falta @Valid, la regla existe pero nadie la revisa y el error aparece más adelante, como un 500.' },
    deliverable: 'Tu CRUD con validación y un manejador global, más ejemplos de respuesta de cada error.',
    criteria: ['Separo DTOs de entidades.', 'Valido la entrada con anotaciones y @Valid.', 'Centralizo los errores en un solo lugar.'],
    review: 'Otro día, agrega una regla nueva y su mensaje de error sin consultar el código anterior.',
  },
  {
    id: 'sb-jpa', title: 'Datos con Spring Data JPA', phase: 'APIs bien hechas', hours: [5, 8],
    goal: 'Guardar y consultar datos con entidades y repositorios, entendiendo qué SQL generan.',
    explanation: 'Una @Entity representa una tabla y cada campo una columna. Un repositorio que extiende JpaRepository te da guardar, buscar y borrar sin escribir SQL. Los métodos con nombres como findByNombre generan la consulta a partir del nombre. @Transactional agrupa operaciones para que se guarden todas o ninguna. Activa el log de SQL para ver lo que se ejecuta: así detectas consultas de más, como el problema N+1 al recorrer relaciones.',
    example: '@Entity\npublic class Producto {\n  @Id @GeneratedValue Long id;\n  String nombre;\n  BigDecimal precio;\n}\n\npublic interface ProductoRepository extends JpaRepository<Producto, Long> {\n  List<Producto> findByNombreContainingIgnoreCase(String texto);\n}\n\n# application.properties\nspring.jpa.show-sql=true',
    resources: [
      r('Spring · guía Accessing Data with JPA', guide('accessing-data-jpa'), 'Sigue la guía y luego conecta tu CRUD a la base de datos.'),
      r('Spring Data JPA · métodos de consulta', 'https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html', 'Revisa la tabla de palabras clave y crea dos consultas propias.'),
      r('Spring · @Transactional', framework('data-access/transaction/declarative/annotations.html'), 'Lee cuándo se revierte una transacción y en qué casos no.'),
    ],
    practice: [
      'Sin IA, conecta tu CRUD a una base H2 y luego a la base que usan en el trabajo.',
      'Activa show-sql, ejecuta tus endpoints y copia el SQL que genera cada uno.',
      'Crea una relación uno a muchos y reproduce el problema N+1 con el log abierto.',
    ],
    exercise: { prompt: 'Un método guarda un pedido y sus líneas, y falla a la mitad. Sin @Transactional, ¿qué queda en la base?', answer: 'Queda lo que alcanzó a guardarse: el pedido sin todas sus líneas. Con @Transactional, al fallar se revierte todo y la base queda como estaba.' },
    deliverable: 'Tu CRUD conectado a base de datos, con el SQL de cada operación y el caso N+1 explicado.',
    criteria: ['Escribo una entidad y su repositorio.', 'Leo el SQL que genera JPA.', 'Explico qué hace @Transactional y cuándo revierte.'],
    review: 'Otro día, escribe de memoria una consulta derivada y comprueba su SQL.',
  },
  {
    id: 'sb-config', title: 'Configuración, perfiles y secretos', phase: 'Como en el trabajo', hours: [2, 3],
    goal: 'Entender de dónde salen los valores de configuración en cada ambiente.',
    explanation: 'Spring Boot lee la configuración de application.properties o .yml, de variables de entorno y de argumentos, en un orden de prioridad definido. Los perfiles, como dev o prod, cargan archivos distintos, por ejemplo application-prod.properties. Con @Value o @ConfigurationProperties lees esos valores en tu código. Las contraseñas y llaves nunca van en el repositorio: se pasan por variables de entorno.',
    example: '# application.properties\napp.descuento-maximo=20\nspring.datasource.password=${DB_PASSWORD}\n\n@ConfigurationProperties(prefix = "app")\npublic record AppConfig(int descuentoMaximo) {}',
    resources: [
      r('Spring Boot · configuración externa', boot('features/external-config.html'), 'Lee el orden de prioridad de las fuentes de configuración.'),
      r('Spring Boot · perfiles', boot('features/profiles.html'), 'Activa un perfil y comprueba qué archivo se carga.'),
    ],
    practice: [
      'Sin IA, crea dos perfiles con un valor distinto y arranca la app con cada uno.',
      'Sobrescribe un valor con una variable de entorno y comprueba que gana sobre el archivo.',
      'Revisa los perfiles del proyecto del trabajo y anota qué cambia entre ambientes.',
    ],
    exercise: { prompt: 'El archivo dice puerto 8080 y la variable de entorno SERVER_PORT=9090. ¿En qué puerto arranca?', answer: 'En el 9090. Las variables de entorno tienen prioridad sobre application.properties.' },
    deliverable: 'Una tabla de los ambientes del trabajo con qué valores cambian y de dónde salen.',
    criteria: ['Explico el orden de prioridad de la configuración.', 'Activo perfiles distintos.', 'Mantengo secretos fuera del código.'],
    review: 'Otro día, explica sin mirar cómo llega la contraseña de la base de datos a producción.',
  },
  {
    id: 'sb-testing', title: 'Pruebas con JUnit y MockMvc', phase: 'Como en el trabajo', hours: [4, 7],
    goal: 'Probar servicios y endpoints para cambiar código sin miedo.',
    explanation: 'Con JUnit 5 pruebas una clase sola: preparas, ejecutas y compruebas. Para un servicio, pasas un repositorio falso por el constructor. @WebMvcTest levanta solo la capa web y con MockMvc simulas peticiones HTTP y revisas el código y el JSON. @DataJpaTest levanta solo JPA con una base en memoria. @SpringBootTest levanta todo y es más lento: úsalo para pocos casos de punta a punta.',
    example: '@WebMvcTest(ProductoController.class)\nclass ProductoControllerTest {\n  @Autowired MockMvc mvc;\n  @MockitoBean ProductoService servicio;\n\n  @Test\n  void devuelve404SiNoExiste() throws Exception {\n    when(servicio.buscar(5L)).thenThrow(new NoEncontrado(5L));\n    mvc.perform(get("/api/productos/5")).andExpect(status().isNotFound());\n  }\n}',
    resources: [
      r('Spring · guía Testing the Web Layer', guide('testing-web'), 'Sigue la guía y escribe una prueba de tu propio controlador.'),
      r('Spring Boot · probar aplicaciones', boot('testing/spring-boot-applications.html'), 'Compara @WebMvcTest, @DataJpaTest y @SpringBootTest.'),
      r('JUnit 5 · guía de usuario', 'https://junit.org/junit5/docs/current/user-guide/', 'Consulta las aserciones y @BeforeEach cuando los necesites.'),
    ],
    practice: [
      'Sin IA, escribe pruebas para tu servicio: un caso normal, un caso de error y un caso límite.',
      'Escribe pruebas con MockMvc para el 200, el 201, el 400 y el 404 de tu CRUD.',
      'Ejecuta las pruebas del proyecto del trabajo y lee una que no entiendas hasta poder explicarla.',
    ],
    exercise: { prompt: '¿Por qué no usar @SpringBootTest para todas las pruebas?', answer: 'Porque levanta toda la aplicación en cada clase de prueba y es lenta. Las pruebas por capa son más rápidas y, cuando fallan, te dicen exactamente qué parte se rompió.' },
    deliverable: 'Un conjunto de pruebas de tu CRUD que pase completo y una explicación de una prueba del trabajo.',
    criteria: ['Pruebo un servicio sin levantar Spring.', 'Pruebo un endpoint con MockMvc.', 'Elijo el tipo de prueba según lo que quiero comprobar.'],
    review: 'Otro día, rompe tu código a propósito y comprueba que una prueba lo detecta.',
  },
  {
    id: 'sb-debug-logs', title: 'Depurar y leer logs', phase: 'Como en el trabajo', hours: [2, 4],
    goal: 'Encontrar la causa de un error leyendo el stack trace, los logs y el depurador.',
    explanation: 'Un stack trace se lee de arriba hacia abajo: la primera línea dice la excepción y el mensaje, y las líneas "Caused by" dicen la causa real. Busca la primera línea que pertenezca a tu paquete: ahí empieza tu código. El log de Spring tiene niveles (ERROR, WARN, INFO, DEBUG) que se ajustan por paquete. Con un breakpoint detienes la ejecución y miras los valores reales en vez de suponerlos. Actuator expone el estado de la aplicación, por ejemplo /actuator/health.',
    example: '# application.properties\nlogging.level.com.tutienda=DEBUG\nlogging.level.org.hibernate.SQL=DEBUG\n\nprivate static final Logger log = LoggerFactory.getLogger(PedidoService.class);\nlog.info("Creando pedido para cliente {}", clienteId);',
    resources: [
      r('Spring Boot · logging', boot('features/logging.html'), 'Cambia el nivel de log de tu paquete y observa la diferencia.'),
      r('IntelliJ IDEA · depurar código', 'https://www.jetbrains.com/help/idea/debugging-code.html', 'Practica breakpoints condicionales y evaluar expresiones.'),
      r('Spring · guía Actuator', guide('actuator-service'), 'Activa Actuator y consulta el endpoint de salud.'),
    ],
    practice: [
      'Sin IA, provoca tres errores distintos en tu app y encuentra la línea culpable en el stack trace.',
      'Pon un breakpoint en un servicio, envía una petición y revisa los valores paso a paso.',
      'La próxima vez que falle algo en el trabajo, encuentra la causa antes de pedir ayuda a la IA y anota cuánto tardaste.',
    ],
    exercise: { prompt: 'Un stack trace empieza con una excepción de Spring y abajo dice "Caused by: NullPointerException at PedidoService.java:42". ¿Dónde buscas?', answer: 'En PedidoService, línea 42. La excepción de arriba es la consecuencia; la causa real es el NullPointerException de tu código.' },
    deliverable: 'Tres errores que provocaste, con la línea culpable y cómo la encontraste.',
    criteria: ['Encuentro la causa real en un stack trace.', 'Uso breakpoints en lugar de prints.', 'Ajusto el nivel de log de un paquete.'],
    review: 'Otro día, toma un error real del trabajo y explica su stack trace sin ayuda.',
  },
  {
    id: 'sb-security', title: 'Seguridad básica con Spring Security', phase: 'Profundizar', hours: [4, 6],
    goal: 'Entender cómo Spring Security decide si una petición pasa o no.',
    explanation: 'Spring Security funciona con una cadena de filtros que revisa cada petición antes de llegar al controlador. Primero autentica, es decir, averigua quién eres, y después autoriza, es decir, decide si puedes hacer eso. La configuración se declara con un bean SecurityFilterChain, donde dices qué rutas son públicas y cuáles piden un rol. Un 401 significa que no te identificaste; un 403 significa que te identificaste pero no tienes permiso.',
    example: '@Bean\nSecurityFilterChain seguridad(HttpSecurity http) throws Exception {\n  return http\n    .authorizeHttpRequests(a -> a\n      .requestMatchers("/api/publico/**").permitAll()\n      .requestMatchers("/api/admin/**").hasRole("ADMIN")\n      .anyRequest().authenticated())\n    .httpBasic(Customizer.withDefaults())\n    .build();\n}',
    resources: [
      r('Spring Security · arquitectura', 'https://docs.spring.io/spring-security/reference/servlet/architecture.html', 'Lee cómo funciona la cadena de filtros. Dibuja el recorrido de una petición.'),
      r('Spring · guía Securing a Web Application', guide('securing-web'), 'Sigue la guía y luego protege una ruta de tu CRUD.'),
    ],
    practice: [
      'Sin IA, protege tu CRUD: lectura pública y escritura solo para un usuario con rol.',
      'Provoca un 401 y un 403 y explica la diferencia con tus propias peticiones.',
      'Revisa cómo autentica el proyecto del trabajo, por ejemplo con JWT o sesión, y dibuja el recorrido.',
    ],
    exercise: { prompt: 'Un usuario con sesión iniciada recibe 403 al borrar. ¿Qué revisas?', answer: 'Su rol y la regla de esa ruta. Un 403 significa que sí está autenticado pero no tiene el permiso que la regla pide, así que no es un problema de contraseña.' },
    deliverable: 'Tu CRUD con rutas protegidas y un dibujo del recorrido de una petición por los filtros.',
    criteria: ['Distingo autenticación de autorización.', 'Explico la diferencia entre 401 y 403.', 'Protejo rutas según el rol.'],
    review: 'Otro día, explica sin mirar cómo se autentica una petición en el proyecto del trabajo.',
  },
  {
    id: 'sb-capstone', title: 'Proyecto sin IA de punta a punta', phase: 'Demostrarlo', hours: [8, 14],
    goal: 'Construir una función completa sin IA y explicar una función real del trabajo.',
    explanation: 'Este módulo prueba que ya no dependes de la IA. Construye una API pequeña de punta a punta con lo que aprendiste: entidad, repositorio, servicio, controlador, validación, errores, configuración, pruebas y seguridad. Puedes consultar documentación oficial, pero no pedirle código a una IA. Después, elige una función real del trabajo y explícala completa a alguien de tu equipo. Al terminar, usa la IA solo para revisar tu código y compara sus sugerencias con lo que tú decidiste.',
    example: 'Idea: API de metas de ahorro.\nPOST /api/metas          crea una meta (nombre, monto objetivo)\nPOST /api/metas/{id}/aportes  registra un aporte\nGET  /api/metas/{id}     devuelve el avance en porcentaje',
    resources: [
      r('Spring Initializr', 'https://start.spring.io/', 'Arranca el proyecto con Web, Validation, Data JPA, H2 y Security.', 'Inglés; interfaz sencilla'),
      r('Maven en cinco minutos', 'https://maven.apache.org/guides/getting-started/maven-in-five-minutes.html', 'Repasa cómo compilar, probar y empaquetar desde la terminal.'),
    ],
    practice: [
      'Escribe primero en papel los endpoints, las reglas y los errores. Después programa.',
      'Constrúyelo sin IA. Cada vez que te atores, anota la duda y resuélvela con documentación oficial.',
      'Explica una función real del trabajo a un compañero, de la petición a la base de datos.',
    ],
    exercise: { prompt: '¿Cómo sabes si ya cumpliste la meta de esta ruta?', answer: 'Cuando puedes construir una función completa sin IA y explicar una función real del trabajo de principio a fin. Que la IA lo haga más rápido no importa: importa que tú lo entiendas.' },
    deliverable: 'El repositorio de tu API con pruebas pasando, tu lista de dudas resueltas y la explicación de una función del trabajo.',
    criteria: ['Construí la API completa sin pedir código a una IA.', 'Las pruebas pasan y cubren los errores principales.', 'Expliqué una función real del trabajo a otra persona.'],
    review: 'Un mes después, agrega una función nueva a tu API sin mirar tus notas.',
  },
];

export const java: LearningPath = {
  id: 'java',
  title: 'Java y Spring Boot',
  symbol: '{ }',
  subtitle: 'Entiende el backend de tu trabajo y prográmalo sin IA.',
  level: 'Backend · Spring Boot · sin IA',
  minutes: 30,
  color: 'achievement',
  intro: 'Esta ruta tiene una meta concreta: entender lo que se supone que haces en el trabajo. Cada módulo usa el mismo stack, Java con Spring Boot, y se trabaja en sesiones de 30 minutos. Siempre que puedas, practica con el código real de tu trabajo.',
  routine: [
    'Una sesión de 30 minutos al día, en la tarde. El aviso de las 6:10 te lo recuerda.',
    'Primero intenta sin IA. Consulta solo documentación oficial.',
    'Si te atoras más de 10 minutos, anota la duda y sigue con otra parte. Resuélvela en la siguiente sesión.',
    'Usa la IA solo al final, para revisar lo que ya escribiste y entender por qué sugiere otra cosa.',
    'Registra en Mi día los minutos que realmente estudiaste.',
  ],
  scope: 'El objetivo es que entiendas y puedas escribir el backend de tu trabajo sin depender de la IA. No sustituye la revisión de código de tu equipo ni asigna un nivel.',
  stages,
};
