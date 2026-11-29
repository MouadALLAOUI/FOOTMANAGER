<?php

namespace App\Domains\Tournament\Support;

/**
 * General football rules used as the starting point of every tournament.
 * Organizers can keep, edit, disable them, or add their own rules.
 */
final class DefaultRegulations
{
    public static function items(): array
    {
        return [
            ['key' => 'fifa_duration', 'title' => 'مدة المباراة', 'body' => 'شوطان متساويان، ومدة كل شوط تحددها إعدادات البطولة. ويحتسب الوقت بالإضافة المعلنة من الحكم.', 'source' => 'fifa', 'enabled' => true],
            ['key' => 'fifa_players', 'title' => 'عدد اللاعبين', 'body' => 'يلعب كل فريق بأحد عشر لاعباً كحد أقصى، مع حارس مرمى واحد، وتحدد اللائحة عدد البدلاء المسجلين.', 'source' => 'fifa', 'enabled' => true],
            ['key' => 'fifa_substitutions', 'title' => 'التبديلات', 'body' => 'يُسمح بعدد التبديلات الذي يحدده المنظمون، ويُسجَّل كل تبديل في سجل المباراة.', 'source' => 'fifa', 'enabled' => true],
            ['key' => 'fifa_cards', 'title' => 'البطاقات', 'body' => 'الإنذار بالبطاقة الصفراء، والإنذار الثاني في المباراة نفسها يعني الطرد، والبطاقة الحمراء طرد مباشر.', 'source' => 'fifa', 'enabled' => true],
            ['key' => 'fifa_offside', 'title' => 'التسلل', 'body' => 'يُحتسب التسلل وفق قواعد التسلل المعتمدة لدى الاتحاد الدولي لكرة القدم (الفيفا).', 'source' => 'fifa', 'enabled' => true],
            ['key' => 'fifa_fouls', 'title' => 'الأخطاء والمخالفات', 'body' => 'تُحتسب الأخطاء والضربات الحرة وركلات الجزاء وفق القانون، وتُسجَّل في المباراة.', 'source' => 'fifa', 'enabled' => true],
            ['key' => 'fifa_ranking', 'title' => 'احتساب الترتيب', 'body' => 'الفوز بثلاث نقاط، والتعادل بنقطة، والخسارة بلا نقاط. ثم يحتكم الترتيب إلى فارق الأهداف، ثم الأهداف المسجلة.', 'source' => 'fifa', 'enabled' => true],
            ['key' => 'fifa_knockout', 'title' => 'التعادل في الأدوار الإقصائية', 'body' => 'عند التعادل في دور إقصائي يُلعب وقت إضافي، ثم ركلات الترجيح إن استمر التعادل.', 'source' => 'fifa', 'enabled' => true],
            ['key' => 'fifa_forfeit', 'title' => 'الانسحاب والإقصاء', 'body' => 'يُحتسب الفوز الاعتباري للفريق المقابل وفق لائحة البطولة المعتمدة، ويُسجَّل ذلك في الترتيب.', 'source' => 'fifa', 'enabled' => true],
        ];
    }
}
